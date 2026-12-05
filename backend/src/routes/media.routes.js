import { Router } from 'express';
import { downloadMedia, uploadMedia } from '../controllers/media.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import { validateBody, validateParams } from '../middlewares/validate.js';
import { mediaParamsSchema, uploadMediaSchema } from '../schemas/media.schema.js';

export const mediaRouter = Router();

mediaRouter.post('/', requireAuth, uploadImage, validateBody(uploadMediaSchema), uploadMedia);
mediaRouter.get('/:mediaId', requireAuth, validateParams(mediaParamsSchema), downloadMedia);