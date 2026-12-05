import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { loginLimit, registerLimit } from '../middlewares/rateLimits.js';
import { validateBody } from '../middlewares/validate.js';
import { loginSchema, registerSchema } from '../schemas/auth.schema.js';

export const authRouter = Router();

authRouter.post('/register', registerLimit, validateBody(registerSchema), controller.register);
authRouter.post('/login', loginLimit, validateBody(loginSchema), controller.login);
authRouter.get('/me', requireAuth, controller.me);
