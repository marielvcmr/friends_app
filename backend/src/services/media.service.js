import { randomUUID } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import { getObject, putObject } from '../clients/storage.js';
import { IMAGE_TYPES, STAGED_MEDIA_TTL_MS } from '../constants/media.js';
import { Friendship } from '../models/friendship.model.js';
import { Media } from '../models/media.model.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { pairKey } from '../utils/pairKey.js';
import { Post } from '../models/post.model.js';
import { canReadWall } from './posts.service.js';
import { Message } from '../models/message.model.js';
import { loadChat } from './chats.service.js';

export async function stageImage(ownerId, purpose, file, chatId = null) {
  if (purpose === 'chat') {
    const { canSend } = await loadChat(ownerId, chatId);

    if (!canSend) {
      throw new AppError(403, 'FORBIDDEN', 'This chat is read-only');
    }
  }

  if (!file?.buffer?.length) {
    throw new AppError(400, 'BAD_REQUEST', 'An image file is required');
  }

  let detected;

  try {
    detected = await fileTypeFromBuffer(file.buffer);
  } catch {
    throw new AppError(400, 'BAD_REQUEST', 'Invalid image file');
  }

  if (!IMAGE_TYPES.includes(detected?.mime)) {
    throw new AppError(400, 'BAD_REQUEST', 'Use a JPEG, PNG, or WebP image');
  }

  const storageKey = `friends-app/${randomUUID()}`;

  const media = await Media.create({
    ownerId,
    purpose,
    chatId,
    storageKey,
    mimeType: detected.mime,
    size: file.buffer.length,
    status: 'staged',
  });

  await putObject(storageKey, file.buffer, detected.mime);

  return {
    _id: media.id,
    purpose: media.purpose,
    mimeType: media.mimeType,
    size: media.size,
    status: media.status,
  };
}

async function canReadAttachedImage(media, viewerId) {
  if (media.purpose === 'chat') {
    const message = await Message.exists({
      chatId: media.chatId,
      senderId: media.ownerId,
      mediaId: media._id,
      type: 'image',
    });

    if (!message) return false;

    try {
      await loadChat(viewerId, media.chatId.toString());
      return true;
    } catch (error) {
      if (error instanceof AppError && error.status === 404) return false;
      throw error;
    }
  }

  const owner = await User.findOne({
    _id: media.ownerId,
    deletingAt: null,
  }).select('avatarMediaId photoIds');

  if (!owner) return false;

  if (media.purpose === 'avatar') {
    return owner.avatarMediaId?.equals(media._id) === true;
  }

  if (media.purpose === 'post') {
    const post = await Post.exists({ mediaId: media._id, authorId: media.ownerId });

    if (!post) return false;

    return canReadWall(viewerId, media.ownerId.toString());
  }

  if (media.purpose !== 'profile') return false;
  if (!owner.photoIds.some(id => id.equals(media._id))) return false;
  if (owner.id === viewerId) return true;

  const pair = pairKey(owner.id, viewerId);
  return Boolean(await Friendship.exists({ ...pair, status: 'accepted' }));
}

export async function readImage(viewerId, mediaId) {
  const media = await Media.findOne({
    _id: mediaId,
    status: { $in: ['staged', 'attached'] },
  });

  if (!media) {
    throw new AppError(404, 'NOT_FOUND', 'Image not found');
  }

  const allowed = media.status === 'staged'
    ? media.ownerId.toString() === viewerId &&
      media.createdAt.getTime() > Date.now() - STAGED_MEDIA_TTL_MS
    : await canReadAttachedImage(media, viewerId);

  if (!allowed) {
    throw new AppError(404, 'NOT_FOUND', 'Image not found');
  }

  return {
    mimeType: media.mimeType,
    stream: await getObject(media.storageKey, media.mimeType),
  };
}
