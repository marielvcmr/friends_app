import mongoose from 'mongoose';
import { MAX_PROFILE_PHOTOS, STAGED_MEDIA_TTL_MS } from '../constants/media.js';
import { Media } from '../models/media.model.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { privateUser } from '../utils/serializers.js';

async function findOwner(ownerId, session) {
  const owner = await User.findOne({ _id: ownerId, deletingAt: null }).session(session);

  if (!owner) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  return owner;
}

export async function claimStagedMedia(ownerId, mediaId, purpose, session, chatId = null) {
  const result = await Media.updateOne(
    {
      _id: mediaId,
      ownerId,
      purpose,
      chatId,
      status: 'staged',
      createdAt: { $gt: new Date(Date.now() - STAGED_MEDIA_TTL_MS) },
    },
    { $set: { status: 'attached' } },
    { session },
  );

  if (result.matchedCount !== 1) {
    throw new AppError(409, 'CONFLICT', 'Image is unavailable for this action');
  }
}

export function markDeleting(ownerId, mediaId, session) {
  return Media.updateOne(
    { _id: mediaId, ownerId, status: 'attached' },
    { $set: { status: 'deleting' } },
    { session },
  );
}

export function setAvatar(ownerId, mediaId) {
  return mongoose.connection.transaction(async session => {
    const owner = await findOwner(ownerId, session);
    const previous = owner.avatarMediaId;

    if (previous?.toString() === mediaId) return privateUser(owner);

    await claimStagedMedia(ownerId, mediaId, 'avatar', session);
    owner.avatarMediaId = mediaId;
    await owner.save({ session });

    if (previous) await markDeleting(ownerId, previous, session);

    return privateUser(owner);
  });
}

export function removeAvatar(ownerId) {
  return mongoose.connection.transaction(async session => {
    const owner = await findOwner(ownerId, session);
    const previous = owner.avatarMediaId;

    if (!previous) return;

    owner.avatarMediaId = null;
    await owner.save({ session });
    await markDeleting(ownerId, previous, session);
  });
}

export function addPhoto(ownerId, mediaId) {
  return mongoose.connection.transaction(async session => {
    const owner = await findOwner(ownerId, session);

    if (owner.photoIds.length >= MAX_PROFILE_PHOTOS) {
      throw new AppError(409, 'CONFLICT', 'Gallery already has six photos');
    }

    await claimStagedMedia(ownerId, mediaId, 'profile', session);
    owner.photoIds.push(mediaId);
    await owner.save({ session });

    return privateUser(owner);
  });
}

export function removePhoto(ownerId, mediaId) {
  return mongoose.connection.transaction(async session => {
    const owner = await findOwner(ownerId, session);
    const photos = owner.photoIds.filter(id => id.toString() !== mediaId);

    if (photos.length === owner.photoIds.length) {
      throw new AppError(404, 'NOT_FOUND', 'Photo not found');
    }

    owner.photoIds = photos;
    await owner.save({ session });
    await markDeleting(ownerId, mediaId, session);
  });
}
