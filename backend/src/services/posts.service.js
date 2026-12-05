import mongoose from 'mongoose';
import { Friendship } from '../models/friendship.model.js';
import { Post } from '../models/post.model.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { pairKey } from '../utils/pairKey.js';
import { claimStagedMedia, markDeleting } from './profileMedia.service.js';

function postDto(post) {
  return {
    _id: post._id.toString(),
    authorId: post.authorId.toString(),
    text: post.text,
    mediaId: post.mediaId?.toString() ?? null,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

export async function canReadWall(viewerId, authorId) {
  if (viewerId === authorId) return true;

  const pair = pairKey(viewerId, authorId);
  return Boolean(await Friendship.exists({ ...pair, status: 'accepted' }));
}

export async function listWallPosts(viewerId, authorId, { page, limit }) {
  const author = await User.exists({ _id: authorId, deletingAt: null });

  if (!author) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  if (!(await canReadWall(viewerId, authorId))) {
    throw new AppError(403, 'FORBIDDEN', 'This wall is only visible to friends');
  }

  const filter = { authorId };

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Post.countDocuments(filter),
  ]);

  return { data: posts.map(postDto), page, limit, total };
}

export function createPost(authorId, { text = null, mediaId = null }) {
  return mongoose.connection.transaction(async session => {
    if (mediaId) {
      await claimStagedMedia(authorId, mediaId, 'post', session);
    }

    const post = new Post({ authorId, text, mediaId });
    await post.save({ session });

    return postDto(post);
  });
}

async function findOwnPost(authorId, postId, session) {
  const post = await Post.findOne({ _id: postId, authorId }).session(session);

  if (!post) {
    throw new AppError(404, 'NOT_FOUND', 'Post not found');
  }

  return post;
}

export function updatePost(authorId, postId, changes) {
  return mongoose.connection.transaction(async session => {
    const post = await findOwnPost(authorId, postId, session);
    const previousMediaId = post.mediaId?.toString() ?? null;

    const nextText = changes.text === undefined ? post.text : changes.text;
    const nextMediaId = changes.mediaId === undefined
      ? previousMediaId
      : changes.mediaId;

    if (!nextText && !nextMediaId) {
      throw new AppError(400, 'VALIDATION_ERROR', 'A post needs text or an image');
    }

    const imageChanged = nextMediaId !== previousMediaId;

    if (imageChanged && nextMediaId) {
      await claimStagedMedia(authorId, nextMediaId, 'post', session);
    }

    post.text = nextText;
    post.mediaId = nextMediaId;
    await post.save({ session });

    if (imageChanged && previousMediaId) {
      await markDeleting(authorId, previousMediaId, session);
    }

    return postDto(post);
  });
}

export function deletePost(authorId, postId) {
  return mongoose.connection.transaction(async session => {
    const post = await findOwnPost(authorId, postId, session);

    if (post.mediaId) {
      await markDeleting(authorId, post.mediaId, session);
    }

    await post.deleteOne({ session });
  });
}