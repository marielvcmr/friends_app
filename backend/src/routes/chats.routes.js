import { Router } from 'express';
import * as controller from '../controllers/chats.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.js';
import {
  chatListSchema,
  chatParamsSchema,
  historySchema,
  readSchema,
} from '../schemas/chat.schema.js';

export const chatsRouter = Router();

chatsRouter.use(requireAuth);
chatsRouter.get('/', validateQuery(chatListSchema), controller.list);
chatsRouter.get(
  '/:id/messages',
  validateParams(chatParamsSchema),
  validateQuery(historySchema),
  controller.history,
);
chatsRouter.patch(
  '/:id/read',
  validateParams(chatParamsSchema),
  validateBody(readSchema),
  controller.read,
);
