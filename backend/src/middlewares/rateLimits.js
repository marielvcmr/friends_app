import { rateLimit } from 'express-rate-limit';

function limitRequests(options) {
  return rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    ...options,
    handler: (_request, response) => {
      response.status(429).json({
        error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.' },
      });
    },
  });
}

export const registerLimit = limitRequests({ windowMs: 15 * 60 * 1000, limit: 10 });
export const loginLimit = limitRequests({ windowMs: 15 * 60 * 1000, limit: 20 });

export const uploadLimit = limitRequests({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: request => request.user.id,
});