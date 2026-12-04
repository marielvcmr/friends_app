import { Router } from 'express';
import { explore, profile, updateMe } from '../controllers/users.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.js';
import { exploreUsersSchema, userProfileParamsSchema, updateProfileSchema } from '../schemas/user.schema.js';

export const usersRouter = Router();

usersRouter.patch('/me', requireAuth, validateBody(updateProfileSchema), updateMe);

usersRouter.get('/', requireAuth, validateQuery(exploreUsersSchema), explore);
usersRouter.get('/:id', requireAuth, validateParams(userProfileParamsSchema), profile);