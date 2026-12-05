import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { User } from '../models/user.model.js';
import { sendMessageSchema } from '../schemas/chat.schema.js';
import { sendMessage, withChatWrites } from '../services/chats.service.js';
import { AppError } from '../utils/appError.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { notifyUsers, setSocketServer, userRoom } from './notifier.js';

async function hasActiveSession(socket) {
  if (Date.now() >= socket.data.expiresAt) return false;
  return Boolean(await User.exists({ _id: socket.data.userId, deletingAt: null }));
}

export function attachSockets(server, corsOrigins = []) {
  const io = new Server(server, {
    transports: ['websocket'],
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      callback(null, origin === undefined || corsOrigins.includes(origin));
    },
  });
  setSocketServer(io);

  io.use(async (socket, next) => {
    try {
      const claims = verifyAccessToken(socket.handshake.auth.token);

      if (typeof claims?.sub !== 'string' ||
          !mongoose.isObjectIdOrHexString(claims.sub) ||
          !Number.isFinite(claims.exp)) {
        return next(new Error('Unauthorized'));
      }

      socket.data.userId = claims.sub;
      socket.data.expiresAt = claims.exp * 1000;

      if (!(await hasActiveSession(socket))) {
        return next(new Error('Unauthorized'));
      }

      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  const sends = new Map();

  const sweepTimer = setInterval(() => {
    const now = Date.now();

    for (const [userId, window] of sends) {
      if (window.endsAt <= now) sends.delete(userId);
    }
  }, 60_000);

  sweepTimer.unref();
  server.once('close', () => clearInterval(sweepTimer));

  function allowSend(userId) {
    const now = Date.now();
    let window = sends.get(userId);

    if (!window || window.endsAt <= now) {
      window = { count: 0, endsAt: now + 60_000 };
      sends.set(userId, window);
    }

    if (window.count >= 30) return false;

    window.count += 1;
    return true;
  }

  io.on('connection', socket => {
    const userId = socket.data.userId;
    socket.join(userRoom(userId));

    const expiryDelay = Math.max(0, socket.data.expiresAt - Date.now());
    const expiryTimer = setTimeout(
      () => socket.disconnect(true),
      Math.min(expiryDelay, 2_147_483_647),
    );

    const checkAccount = async () => {
      try {
        if (!(await hasActiveSession(socket))) socket.disconnect(true);
      } catch {
        socket.disconnect(true);
      }
    };
    const accountTimer = setInterval(checkAccount, 30_000);

    socket.once('disconnect', () => {
      clearTimeout(expiryTimer);
      clearInterval(accountTimer);
    });

    void checkAccount();

    socket.on('message:send', async (payload, ack) => {
      if (typeof ack !== 'function') return;

      try {
        if (!(await hasActiveSession(socket))) {
          ack({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Session expired' } });
          socket.disconnect(true);
          return;
        }

        if (!allowSend(userId)) {
          ack({
            ok: false,
            error: { code: 'RATE_LIMITED', message: 'Too many messages. Try again later.' },
          });
          return;
        }

        const parsed = sendMessageSchema.safeParse(payload);

        if (!parsed.success) {
          ack({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid message' } });
          return;
        }

        await withChatWrites(userId, parsed.data.chatId, async () => {
          if (!socket.connected || Date.now() >= socket.data.expiresAt) {
            throw new AppError(401, 'UNAUTHORIZED', 'Session expired');
          }

          const { message, peerId, created } = await sendMessage(userId, parsed.data);

          if (created) {
            notifyUsers([userId, peerId], 'message:new', message);
            notifyUsers([userId, peerId], 'chat:updated', { chatId: message.chatId });
          }

          ack({ ok: true, message });
        });
      } catch (error) {
        ack({
          ok: false,
          error: error instanceof AppError
            ? { code: error.code, message: error.message }
            : { code: 'INTERNAL_ERROR', message: 'Could not save the message' },
        });
      }
    });
  });
}
