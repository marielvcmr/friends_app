import bcrypt from 'bcrypt';
import { User } from '../models/user.model.js';
import { AppError, rethrowUserWriteError } from '../utils/appError.js';
import { privateUser } from '../utils/serializers.js';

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