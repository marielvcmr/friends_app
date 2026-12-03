import jwt from 'jsonwebtoken';
import { readEnv } from '../config/env.js';

export function signAccessToken(userId) {
  const env = readEnv();

  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, readEnv().JWT_SECRET, { algorithms: ['HS256'] });
}