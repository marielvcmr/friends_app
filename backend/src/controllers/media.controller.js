import { pipeline } from 'node:stream/promises';
import { withAccountWrites } from '../services/accountWrites.js';
import { withChatWrites } from '../services/chats.service.js';
import { readImage, stageImage } from '../services/media.service.js';


export async function uploadMedia(request, response) {
  const { purpose, chatId } = request.validated.body;
  const userId = request.user.id;
  const upload = () => stageImage(userId, purpose, request.file, chatId);
  const media = purpose === 'chat'
    ? await withChatWrites(userId, chatId, upload)
    : await withAccountWrites([userId], upload);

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
