import multer from 'multer';
import { MAX_IMAGE_BYTES } from '../constants/media.js';
import { AppError } from '../utils/appError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES + 1, files: 1, fields: 2, fieldSize: 128 },
}).single('file');

export function uploadImage(request, response, next) {
  if (!request.is('multipart/form-data')) {
    return next(new AppError(400, 'BAD_REQUEST', 'Use multipart/form-data'));
  }

  upload(request, response, error => {
    if (error?.code === 'LIMIT_FILE_SIZE' || request.file?.size > MAX_IMAGE_BYTES) {
      return next(new AppError(413, 'PAYLOAD_TOO_LARGE', 'Image exceeds 5 MiB'));
    }

    if (error) {
      return next(new AppError(400, 'BAD_REQUEST', 'Invalid image upload'));
    }

    next();
  });
}
