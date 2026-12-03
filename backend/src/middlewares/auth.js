import mongoose from 'mongoose';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { verifyAccessToken } from '../utils/tokens.js';

export async function requireAuth(request, _response, next) {
  const token = /^Bearer\s+(\S+)$/i.exec(request.get('authorization') ?? '')?.[1];

  if (!token) {
    throw new AppError(401, 'UNAUTHORIZED', 'A bearer token is required');
  }

  let claims;

  try {
    claims = verifyAccessToken(token);
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  if (typeof claims?.sub !== 'string' || !mongoose.isObjectIdOrHexString(claims.sub)) {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid token subject');
  }

  const user = await User.findOne({ _id: claims.sub, deletingAt: null });

  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Account is unavailable');
  }

  request.user = user;
  next();
}