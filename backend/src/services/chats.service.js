import mongoose from 'mongoose';
import { Chat } from '../models/chat.model.js';
import { Friendship } from '../models/friendship.model.js';
import { Message } from '../models/message.model.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { publicUser } from '../utils/serializers.js';
import { withAccountWrites } from './accountWrites.js';
import { claimStagedMedia } from './profileMedia.service.js';

function messageDto(message) {
  return {
    _id: message._id.toString(),
    chatId: message.chatId.toString(),
    senderId: message.senderId.toString(),
    clientMessageId: message.clientMessageId,
    type: message.type,
    text: message.text,
    mediaId: message.mediaId?.toString() ?? null,
    createdAt: message.createdAt,
  };
}

export async function loadChat(viewerId, chatId, session = null) {
  const chat = await Chat.findById(chatId).session(session);
  const friendship = chat && await Friendship.findById(chat.friendshipId).session(session);
  const userA = friendship?.userA.toString();
  const userB = friendship?.userB.toString();

  if (!friendship || (viewerId !== userA && viewerId !== userB)) {
    throw new AppError(404, 'NOT_FOUND', 'Chat not found');
  }

  const peerId = viewerId === userA ? userB : userA;
  const peer = await User.exists({ _id: peerId, deletingAt: null }).session(session);

  if (!peer) {
    throw new AppError(404, 'NOT_FOUND', 'Chat not found');
  }

  return {
    chat,
    peerId,
    readField: viewerId === userA ? 'readA' : 'readB',
    canSend: friendship.status === 'accepted',
  };
}

export async function withChatWrites(viewerId, chatId, work) {
  const { peerId } = await loadChat(viewerId, chatId);
  return withAccountWrites([viewerId, peerId], work);
}

function afterMarker(marker) {
  if (!marker) return {};

  return {
    $or: [
      { createdAt: { $gt: marker.createdAt } },
      { createdAt: marker.createdAt, _id: { $gt: marker.messageId } },
    ],
  };
}

export async function listChats(viewer, { page, limit }) {
  const viewerId = viewer._id;

  const chats = await Chat.aggregate([
    {
      $lookup: {
        from: Friendship.collection.name,
        localField: 'friendshipId',
        foreignField: '_id',
        as: 'friendship',
      },
    },
    { $unwind: '$friendship' },
    {
      $match: {
        $or: [
          { 'friendship.userA': viewerId },
          { 'friendship.userB': viewerId },
        ],
      },
    },
    {
      $set: {
        peerId: {
          $cond: [
            { $eq: ['$friendship.userA', viewerId] },
            '$friendship.userB',
            '$friendship.userA',
          ],
        },
        marker: {
          $cond: [{ $eq: ['$friendship.userA', viewerId] }, '$readA', '$readB'],
        },
        sortAt: { $ifNull: ['$lastMessageAt', '$createdAt'] },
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
              username: 1, name: 1, lastName: 1, birthDate: 1,
              bio: 1, interests: 1, avatarMediaId: 1, avatarColor: 1,
            },
          },
        ],
        as: 'peer',
      },
    },
    { $unwind: '$peer' },
    { $sort: { sortAt: -1, _id: -1 } },
    {
      $project: {
        peer: 1,
        marker: 1,
        lastMessageId: 1,
        canSend: { $eq: ['$friendship.status', 'accepted'] },
      },
    },
  ]);

  const unreadCounts = await Promise.all(chats.map(chat =>
    Message.countDocuments({
      chatId: chat._id,
      senderId: { $ne: viewerId },
      ...afterMarker(chat.marker),
    }),
  ));

  const offset = (page - 1) * limit;
  const rows = chats.slice(offset, offset + limit);
  const lastMessageIds = rows.map(chat => chat.lastMessageId).filter(Boolean);
  const lastMessages = await Message.find({ _id: { $in: lastMessageIds } }).lean();
  const previews = new Map(lastMessages.map(message => [message._id.toString(), message]));

  return {
    data: rows.map((chat, index) => {
      const preview = previews.get(chat.lastMessageId?.toString());

      return {
        _id: chat._id.toString(),
        peer: publicUser(chat.peer),
        lastMessage: preview ? messageDto(preview) : null,
        unreadCount: unreadCounts[offset + index],
        canSend: chat.canSend,
      };
    }),
    page,
    limit,
    total: chats.length,
    unreadChatCount: unreadCounts.filter(count => count > 0).length,
  };
}

function decodeCursor(value) {
  try {
    const [timestamp, id, extra] = Buffer.from(value, 'base64url').toString().split('|');
    const createdAt = new Date(timestamp);

    if (extra !== undefined ||
        !/^[a-f0-9]{24}$/.test(id ?? '') ||
        createdAt.toISOString() !== timestamp) {
      throw new Error('Invalid cursor');
    }

    return { createdAt, id };
  } catch {
    throw new AppError(400, 'BAD_REQUEST', 'Invalid message cursor');
  }
}

export async function listMessages(viewerId, chatId, { before, limit }) {
  await loadChat(viewerId, chatId);
  const filter = { chatId };

  if (before) {
    const { createdAt, id } = decodeCursor(before);
    filter.$or = [
      { createdAt: { $lt: createdAt } },
      { createdAt, _id: { $lt: id } },
    ];
  }

  const messages = await Message.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1)
    .lean();

  const rows = messages.slice(0, limit);
  const last = rows.at(-1);

  return {
    data: rows.map(messageDto),
    nextCursor: messages.length > limit
      ? Buffer.from(`${last.createdAt.toISOString()}|${last._id}`).toString('base64url')
      : null,
  };
}

export function markChatRead(viewerId, chatId, messageId) {
  return mongoose.connection.transaction(async session => {
    const { chat, peerId, readField } = await loadChat(viewerId, chatId, session);
    const message = await Message.findOne({ _id: messageId, chatId }).session(session);

    if (!message) {
      throw new AppError(404, 'NOT_FOUND', 'Message not found in this chat');
    }

    const current = chat[readField];
    const isNewer = !current ||
      message.createdAt.getTime() > current.createdAt.getTime() ||
      (message.createdAt.getTime() === current.createdAt.getTime() &&
        message.id > current.messageId.toString());

    if (isNewer) {
      chat[readField] = { messageId: message._id, createdAt: message.createdAt };
      await chat.save({ session });
    }

    return {
      peerId,
      changed: isNewer,
      marker: {
        chatId,
        userId: viewerId,
        messageId: chat[readField].messageId.toString(),
      },
    };
  });
}

export function sendMessage(senderId, input) {
  return mongoose.connection.transaction(async session => {
    const { chat, peerId, canSend } = await loadChat(senderId, input.chatId, session);
    const text = input.text ?? null;
    const mediaId = input.mediaId ?? null;

    const retryKey = {
      chatId: chat._id,
      senderId,
      clientMessageId: input.clientMessageId,
    };

    const existing = await Message.findOne(retryKey).session(session);

    if (existing) {
      if (existing.type !== input.type ||
          existing.text !== text ||
          (existing.mediaId?.toString() ?? null) !== mediaId) {
        throw new AppError(409, 'CONFLICT', 'Message ID is already in use');
      }

      return { message: messageDto(existing), peerId, created: false };
    }

    if (!canSend) {
      throw new AppError(403, 'FORBIDDEN', 'This chat is read-only');
    }

    if (mediaId) {
      await claimStagedMedia(senderId, mediaId, 'chat', session, input.chatId);
    }

    const createdAt = new Date(Math.max(
      Date.now(),
      (chat.lastMessageAt?.getTime() ?? 0) + 1,
    ));

    const message = new Message({
      ...retryKey,
      type: input.type,
      text,
      mediaId,
      createdAt,
    });

    await message.save({ session });
    chat.lastMessageId = message._id;
    chat.lastMessageAt = message.createdAt;
    await chat.save({ session });

    return { message: messageDto(message), peerId, created: true };
  });
}
