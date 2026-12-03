import bcrypt from 'bcrypt';
import { User } from '../models/user.model.js';
import { AppError, rethrowUserWriteError } from '../utils/appError.js';
import { privateUser } from '../utils/serializers.js';
import { signAccessToken } from '../utils/tokens.js';

export async function register({ password, ...profile }) {
  const passwordHash = await bcrypt.hash(password, 12);
  let user;

  try {
    user = await User.create({ ...profile, passwordHash });
  } catch (error) {
    rethrowUserWriteError(error);
  }

  return { token: signAccessToken(user.id), user: privateUser(user) };
}

export async function login({ login: identifier, password }) {
  const field = identifier.includes('@') ? 'email' : 'username';
  const user = await User.findOne({
    [field]: identifier,
    deletingAt: null,
  }).select('+passwordHash');

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid login or password');
  }

  return { token: signAccessToken(user.id), user: privateUser(user) };
}