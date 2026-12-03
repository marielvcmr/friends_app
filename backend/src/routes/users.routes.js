import { Router } from 'express';
import { updateMe } from '../controllers/users.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { updateProfileSchema } from '../schemas/user.schema.js';

export const usersRouter = Router();

usersRouter.patch('/me', requireAuth, validateBody(updateProfileSchema), updateMe);