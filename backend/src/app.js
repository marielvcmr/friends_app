import cors from 'cors';
import express from 'express';
import { authRouter } from './routes/auth.routes.js';
import { usersRouter } from './routes/users.routes.js';
import { AppError } from './utils/appError.js';
import { friendshipsRouter } from './routes/friendships.routes.js';
import { mediaRouter } from './routes/media.routes.js';
import { postsRouter } from './routes/posts.routes.js';
import { chatsRouter } from './routes/chats.routes.js';

export function createApp({ corsOrigins = [], trustProxyHops = 0 } = {}) {
  const app = express();
  const api = express.Router();

  app.set('trust proxy', trustProxyHops);
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json());

  api.get('/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  api.use('/auth', authRouter);
  api.use('/users', usersRouter);
  api.use('/friendships', friendshipsRouter);
  api.use('/media', mediaRouter);
  api.use('/posts', postsRouter);
  api.use('/chats', chatsRouter);

  app.use('/api/v1', api);

  app.use((_request, response) => {
    response.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  app.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);

    if (error instanceof AppError) {
      return response.status(error.status).json({
        error: { code: error.code, message: error.message },
      });
    }

    if (error.type === 'entity.parse.failed') {
      return response.status(400).json({
        error: { code: 'BAD_REQUEST', message: 'Invalid JSON' },
      });
    }

    if (error.type === 'entity.too.large') {
      return response.status(413).json({
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' },
      });
    }

    return response.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
  });

  return app;
}
