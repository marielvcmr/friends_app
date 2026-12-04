import bcrypt from 'bcrypt';
import { User } from '../models/user.model.js';
import { AppError, rethrowUserWriteError } from '../utils/appError.js';
import { privateUser, publicUser } from '../utils/serializers.js';
import { Friendship } from '../models/friendship.model.js';
import { pairKey } from '../utils/pairKey.js';

export async function updateProfile(userId, input) {
  const { currentPassword, password, ...changes } = input;
  const filter = { _id: userId, deletingAt: null };

  if (changes.email !== undefined || password !== undefined) {
    const owner = await User.findOne(filter).select('+passwordHash');

    if (!owner) {
      throw new AppError(401, 'UNAUTHORIZED', 'Account is unavailable');
    }

    if (!currentPassword || !(await bcrypt.compare(currentPassword, owner.passwordHash))) {
      throw new AppError(401, 'UNAUTHORIZED', 'Incorrect current password');
    }

    filter.passwordHash = owner.passwordHash;
  }

  if (password !== undefined) {
    changes.passwordHash = await bcrypt.hash(password, 12);
  }

  let user;

  try {
    user = await User.findOneAndUpdate(filter, { $set: changes }, {
      new: true,
      runValidators: true,
    });
  } catch (error) {
    rethrowUserWriteError(error);
  }

  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Account changed. Sign in and try again');
  }

  return privateUser(user);
}

const publicProfileFields = {
  username: 1,
  name: 1,
  lastName: 1,
  birthDate: 1,
  bio: 1,
  interests: 1,
  avatarMediaId: 1,
  avatarColor: 1,
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function exploreUsers(viewer, { q, interests, page, limit }) {
  const viewerId = viewer._id;

  const filter = {
    _id: { $ne: viewerId },
    deletingAt: null,
  };

  if (q) {
    const search = new RegExp(escapeRegex(q), 'i');

    filter.$or = [
      { username: search },
      { name: search },
      { lastName: search },
    ];
  }

  if (interests) {
    filter.interests = { $in: interests };
  }

  const [result] = await User.aggregate([
    { $match: filter },
    {
      $lookup: {
        from: Friendship.collection.name,
        let: {
          firstId: { $cond: [{ $lt: ['$_id', viewerId] }, '$_id', viewerId] },
          secondId: { $cond: [{ $lt: ['$_id', viewerId] }, viewerId, '$_id'] },
        },
        pipeline: [
          {
            $match: {
              status: { $in: ['pending', 'accepted'] },
              $expr: {
                $and: [
                  { $eq: ['$userA', '$$firstId'] },
                  { $eq: ['$userB', '$$secondId'] },
                ],
              },
            },
          },
          { $project: { _id: 1 } },
          { $limit: 1 },
        ],
        as: 'blockingFriendship',
      },
    },
    { $match: { 'blockingFriendship.0': { $exists: false } } },
    {
      $set: {
        commonInterests: { $setIntersection: ['$interests', viewer.interests] },
      },
    },
    { $set: { commonCount: { $size: '$commonInterests' } } },
    { $project: { ...publicProfileFields, commonInterests: 1, commonCount: 1 } },
    { $sort: { commonCount: -1, _id: 1 } },
    {
      $facet: {
        rows: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        count: [{ $count: 'total' }],
      },
    },
  ]);

  const data = result.rows.map(row => ({
    ...publicUser(row),
    commonInterests: row.commonInterests,
  }));

  return { data, page, limit, total: result.count[0]?.total ?? 0 };
}

function getRelationshipStatus(friendship, viewerId) {
  if (friendship?.status === 'accepted') {
    return 'accepted';
  }

  if (friendship?.status === 'pending') {
    return friendship.requesterId.toString() === viewerId
      ? 'pending_sent'
      : 'pending_received';
  }

  return 'none';
}

export async function getUserProfile(viewer, profileId) {
  const isSelf = viewer.id === profileId;
  const profile = isSelf
    ? viewer
    : await User.findOne({ _id: profileId, deletingAt: null })
      .select({ ...publicProfileFields, photoIds: 1 });

  if (!profile) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  let friendship = null;

  if (!isSelf) {
    friendship = await Friendship.findOne(pairKey(viewer.id, profileId))
      .select('status requesterId');
  }

  const relationshipStatus = isSelf
    ? 'self'
    : getRelationshipStatus(friendship, viewer.id);

  const viewerInterests = new Set(viewer.interests);
  const commonInterests = profile.interests.filter(interest =>
    viewerInterests.has(interest),
  );

  const user = {
    ...publicUser(profile),
    relationshipStatus,
    commonInterests,
  };

  if (relationshipStatus === 'self' || relationshipStatus === 'accepted') {
    user.photoIds = profile.photoIds.map(id => id.toString());
  }

  if (relationshipStatus === 'accepted' ||
      relationshipStatus === 'pending_sent' ||
      relationshipStatus === 'pending_received') {
    user.friendshipId = friendship.id;
  }

  return user;
}