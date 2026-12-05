import { Router } from 'express';
import {
  deleteAvatar,
  deleteMe,
  deletePhoto,
  explore,
  postPhoto,
  profile,
  putAvatar,
  updateMe,
} from '../controllers/users.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.js';
import {
  deleteAccountSchema,
  exploreUsersSchema,
  updateProfileSchema,
  userProfileParamsSchema,
} from '../schemas/user.schema.js';
import { attachMediaSchema, mediaParamsSchema } from '../schemas/media.schema.js';
import { listWall } from '../controllers/posts.controller.js';
import { wallQuerySchema } from '../schemas/post.schema.js';

export const usersRouter = Router();

usersRouter.patch('/me', requireAuth, validateBody(updateProfileSchema), updateMe);
usersRouter.delete('/me', requireAuth, validateBody(deleteAccountSchema), deleteMe);

usersRouter.get('/', requireAuth, validateQuery(exploreUsersSchema), explore);
usersRouter.get(
  '/:id/posts',
  requireAuth,
  validateParams(userProfileParamsSchema),
  validateQuery(wallQuerySchema),
  listWall,
);
usersRouter.get('/:id', requireAuth, validateParams(userProfileParamsSchema), profile);
usersRouter.put('/me/avatar', requireAuth, validateBody(attachMediaSchema), putAvatar);
usersRouter.delete('/me/avatar', requireAuth, deleteAvatar);
usersRouter.post('/me/photos', requireAuth, validateBody(attachMediaSchema), postPhoto);
usersRouter.delete(
  '/me/photos/:mediaId',
  requireAuth,
  validateParams(mediaParamsSchema),
  deletePhoto,
);
