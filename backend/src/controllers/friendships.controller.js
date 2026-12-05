import * as friendships from '../services/friendships.service.js';
import { notifyUsers } from '../sockets/notifier.js';

export async function send(request, response) {
  const { recipientId } = request.validated.body;
  const friendship = await friendships.sendRequest(request.user.id, recipientId);

    notifyUsers(
    [friendship.requesterId, friendship.recipientId],
    'friendship:updated',
    { friendship },
  );

  response.status(201).json({ friendship });
}

export async function list(request, response) {
  const result = await friendships.listFriendships(request.user, request.validated.query);

  response.json(result);
}

export async function update(request, response) {
  const { id } = request.validated.params;
  const { action } = request.validated.body;
  const result = await friendships.updateFriendship(id, request.user.id, action);

    const { friendship } = result;
  const participants = [friendship.requesterId, friendship.recipientId];
  notifyUsers(participants, 'friendship:updated', result);

  if (result.chat) {
    notifyUsers(participants, 'chat:updated', { chatId: result.chat._id });
  }

  response.json(result);
}