import * as chats from '../services/chats.service.js';
import { notifyUsers } from '../sockets/notifier.js';

export async function list(request, response) {
  response.json(await chats.listChats(request.user, request.validated.query));
}

export async function history(request, response) {
  response.json(await chats.listMessages(
    request.user.id,
    request.validated.params.id,
    request.validated.query,
  ));
}

export async function read(request, response) {
  const { peerId, changed, marker } = await chats.markChatRead(
    request.user.id,
    request.validated.params.id,
    request.validated.body.messageId,
  );

  if (changed) {
    const participants = [request.user.id, peerId];
    notifyUsers(participants, 'chat:read', marker);
    notifyUsers(participants, 'chat:updated', { chatId: marker.chatId });
  }

  response.json(marker);
}