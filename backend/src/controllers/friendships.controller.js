import * as friendships from '../services/friendships.service.js';

export async function send(request, response) {
  const { recipientId } = request.validated.body;
  const friendship = await friendships.sendRequest(request.user.id, recipientId);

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

  response.json(result);
}