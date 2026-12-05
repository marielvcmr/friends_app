import { pipeline } from 'node:stream/promises';
import { readImage, stageImage } from '../services/media.service.js';

export async function uploadMedia(request, response) {
  const { purpose } = request.validated.body;
  const media = await stageImage(request.user.id, purpose, request.file);

  response.status(201).json({ media });
}

export async function downloadMedia(request, response) {
  const { mediaId } = request.validated.params;
  const { mimeType, stream } = await readImage(request.user.id, mediaId);

  response.set('Content-Type', mimeType);
  response.set('Cache-Control', 'private, no-store');
  response.set('X-Content-Type-Options', 'nosniff');

  await pipeline(stream, response);
}