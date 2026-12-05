import mongoose from 'mongoose';
import { Chat } from '../models/chat.model.js';
import { Friendship } from '../models/friendship.model.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { pairKey } from '../utils/pairKey.js';
import { friendshipDto, publicUser } from '../utils/serializers.js';
import { withAccountWrites } from './accountWrites.js';

const reopenableStatuses = ['rejected', 'cancelled', 'removed'];

export async function sendRequest(requesterId, recipientId) {
  if (requesterId === recipientId) {
    throw new AppError(400, 'BAD_REQUEST', 'You cannot send a request to yourself');
  }

  const recipient = await User.exists({
    _id: recipientId,
    deletingAt: null,
  });

  if (!recipient) {
    throw new AppError(404, 'NOT_FOUND', 'Recipient not found');
  }

  return withAccountWrites([requesterId, recipientId], () => saveRequest(requesterId, recipientId));
}

async function saveRequest(requesterId, recipientId) {
  const pair = pairKey(requesterId, recipientId);

  const reopened = await Friendship.findOneAndUpdate(
    { ...pair, status: { $in: reopenableStatuses } },
    { $set: { requesterId, status: 'pending' } },
    { returnDocument: 'after', runValidators: true },
  );

  if (reopened) {
    return friendshipDto(reopened);
  }

  try {
    const friendship = await Friendship.create({
      ...pair,
      requesterId,
      status: 'pending',
    });

    return friendshipDto(friendship);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(409, 'CONFLICT', 'This pair already has a request or friendship');
    }

    throw error;
  }
}

export async function listFriendships(viewer, { status, page, limit }) {
  const viewerId = viewer._id;

  const filter = {
    $or: [{ userA: viewerId }, { userB: viewerId }],
    status: status === 'accepted' ? 'accepted' : 'pending',
  };

  if (status === 'received') {
    filter.requesterId = { $ne: viewerId };
  }

  if (status === 'sent') {
    filter.requesterId = viewerId;
  }

  const sortDirection = status === 'received' ? 1 : -1;

  const [result] = await Friendship.aggregate([
    { $match: filter },
    {
      $set: {
        peerId: {
          $cond: [{ $eq: ['$userA', viewerId] }, '$userB', '$userA'],
        },
      },
    },
    {
      $lookup: {
        from: User.collection.name,
        localField: 'peerId',
        foreignField: '_id',
        pipeline: [
          { $match: { deletingAt: null } },
          {
            $project: {
              username: 1,
              name: 1,
              lastName: 1,
              birthDate: 1,
              bio: 1,
              interests: 1,
              avatarMediaId: 1,
              avatarColor: 1,
            },
          },
        ],
        as: 'peer',
      },
    },
    { $unwind: '$peer' },
    { $sort: { updatedAt: sortDirection, _id: sortDirection } },
    {
      $facet: {
        rows: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        count: [{ $count: 'total' }],
      },
    },
  ]);

  const viewerInterests = new Set(viewer.interests);

  const data = result.rows.map(row => ({
    ...friendshipDto(row),
    peer: publicUser(row.peer),
    commonInterests: row.peer.interests.filter(interest => viewerInterests.has(interest)),
  }));

  return { data, page, limit, total: result.count[0]?.total ?? 0 };
}

const transitions = {
  accept: { from: 'pending', to: 'accepted', actor: 'recipient' },
  reject: { from: 'pending', to: 'rejected', actor: 'recipient' },
  cancel: { from: 'pending', to: 'cancelled', actor: 'requester' },
  remove: { from: 'accepted', to: 'removed', actor: 'participant' },
};

export async function updateFriendship(friendshipId, actorId, action) {
  const filter = { _id: friendshipId, $or: [{ userA: actorId }, { userB: actorId }] };
  const pair = await Friendship.findOne(filter).select('userA userB');

  if (!pair) {
    throw new AppError(404, 'NOT_FOUND', 'Friendship not found');
  }

  const peerId = pair.userA.toString() === actorId ? pair.userB : pair.userA;
  return withAccountWrites([actorId, peerId], () => applyTransition(filter, actorId, action));
}

function applyTransition(filter, actorId, action) {
  const transition = transitions[action];

  return mongoose.connection.transaction(async session => {
    const current = await Friendship.findOne(filter).session(session);

    if (!current) {
      throw new AppError(404, 'NOT_FOUND', 'Friendship not found');
    }

    const isRequester = current.requesterId.toString() === actorId;
    const wrongActor =
      (transition.actor === 'recipient' && isRequester) ||
      (transition.actor === 'requester' && !isRequester);

    if (wrongActor) {
      throw new AppError(403, 'FORBIDDEN', 'You cannot perform this action');
    }

    if (current.status !== transition.from) {
      throw new AppError(409, 'CONFLICT', 'This action is unavailable for the current status');
    }

    const activeParticipants = await User.countDocuments({
      _id: { $in: [current.userA, current.userB] },
      deletingAt: null,
    }).session(session);

    if (activeParticipants !== 2) {
      throw new AppError(404, 'NOT_FOUND', 'A participant is unavailable');
    }

    const friendship = await Friendship.findOneAndUpdate(
      {
        _id: current._id,
        status: transition.from,
        requesterId: current.requesterId,
      },
      { $set: { status: transition.to } },
      { session, returnDocument: 'after', runValidators: true },
    );

    if (!friendship) {
      throw new AppError(409, 'CONFLICT', 'The request changed. Refresh and try again');
    }

    const response = { friendship: friendshipDto(friendship) };

    if (action === 'accept') {
      let chat = await Chat.findOne({ friendshipId: friendship._id }).session(session);

      if (!chat) {
        chat = new Chat({ friendshipId: friendship._id });
        await chat.save({ session });
      }

      response.chat = { _id: chat.id };
    }

    if (action === 'remove') {
      const result = await Chat.updateOne(
        { friendshipId: friendship._id },
        { $inc: { __v: 1 } },
        { session, timestamps: false },
      );

      if (result.matchedCount !== 1) {
        throw new Error('Accepted friendship is missing its chat');
      }
    }

    return response;
  });
}
