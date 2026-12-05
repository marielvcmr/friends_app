import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { Chat } from '../models/chat.model.js';
import { Friendship } from '../models/friendship.model.js';
import { Media } from '../models/media.model.js';
import { Message } from '../models/message.model.js';
import { Post } from '../models/post.model.js';
import { User } from '../models/user.model.js';
import { disconnectUser } from '../sockets/notifier.js';
import { AppError } from '../utils/appError.js';
import { withAccountWrites } from './accountWrites.js';

export function beginAccountDeletion(userId, currentPassword) {
  return withAccountWrites([userId], async () => {
    const user = await User.findOne({ _id: userId, deletingAt: null }).select('+passwordHash');

    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new AppError(401, 'UNAUTHORIZED', 'Incorrect current password');
    }

    const result = await User.updateOne(
      { _id: userId, deletingAt: null, passwordHash: user.passwordHash },
      { $set: { deletingAt: new Date() } },
    );

    if (result.matchedCount !== 1) {
      throw new AppError(409, 'CONFLICT', 'Account changed. Try again');
    }

    disconnectUser(userId);
  });
}

export function finishAccountDeletion(userId) {
  return mongoose.connection.transaction(async session => {
    const deletingAccount = { _id: userId, deletingAt: { $ne: null } };
    const reserved = await User.updateOne(
      deletingAccount,
      { $inc: { __v: 1 } },
      { session, timestamps: false },
    );

    if (reserved.matchedCount !== 1) return;

    const participant = { $or: [{ userA: userId }, { userB: userId }] };
    const friendshipIds = await Friendship.find(participant).distinct('_id').session(session);
    const chatFilter = { friendshipId: { $in: friendshipIds } };
    const chatIds = await Chat.find(chatFilter).distinct('_id').session(session);

    await Media.updateMany(
      { $or: [{ ownerId: userId }, { chatId: { $in: chatIds } }] },
      { $set: { status: 'deleting' } },
      { session },
    );
    await Message.deleteMany({ chatId: { $in: chatIds } }, { session });
    await Chat.deleteMany(chatFilter, { session });
    await Friendship.deleteMany(participant, { session });
    await Post.deleteMany({ authorId: userId }, { session });
    await User.deleteOne(deletingAccount, { session });
  });
}
