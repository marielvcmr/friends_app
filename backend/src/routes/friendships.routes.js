import { Router } from 'express';
import * as controller from '../controllers/friendships.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.js';
import {
  friendshipActionSchema,
  friendshipListSchema,
  friendshipParamsSchema,
  sendRequestSchema,
} from '../schemas/friendship.schema.js';

export const friendshipsRouter = Router();

friendshipsRouter.use(requireAuth);

friendshipsRouter.post('/', validateBody(sendRequestSchema), controller.send);
friendshipsRouter.get('/', validateQuery(friendshipListSchema), controller.list);

friendshipsRouter.patch(
  '/:id',
  validateParams(friendshipParamsSchema),
  validateBody(friendshipActionSchema),
  controller.update,
);