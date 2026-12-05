import { Router } from 'express';
import * as controller from '../controllers/posts.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validateBody, validateParams } from '../middlewares/validate.js';
import {
  createPostSchema,
  postParamsSchema,
  updatePostSchema,
} from '../schemas/post.schema.js';

export const postsRouter = Router();

postsRouter.use(requireAuth);

postsRouter.post('/', validateBody(createPostSchema), controller.create);
postsRouter.patch(
  '/:id',
  validateParams(postParamsSchema),
  validateBody(updatePostSchema),
  controller.update,
);
postsRouter.delete('/:id', validateParams(postParamsSchema), controller.remove);