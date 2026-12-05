import { beginAccountDeletion, finishAccountDeletion } from '../services/accountDeletion.service.js';
import { withAccountWrites } from '../services/accountWrites.js';
import { exploreUsers, getUserProfile, updateProfile } from '../services/users.service.js';
import {
  addPhoto,
  removeAvatar,
  removePhoto,
  setAvatar,
} from '../services/profileMedia.service.js';
export async function updateMe(request, response) {
  const userId = request.user.id;
  const user = await withAccountWrites([userId], () => updateProfile(userId, request.validatedBody));
  response.json({ user });
}

export async function deleteMe(request, response) {
  const userId = request.user.id;
  await beginAccountDeletion(userId, request.validatedBody.currentPassword);
  await finishAccountDeletion(userId);
  response.status(204).end();
}

export async function explore(request, response) {
  const result = await exploreUsers(request.user, request.validated.query);
  response.json(result);
}

export async function profile(request, response) {
  const { id } = request.validated.params;
  const user = await getUserProfile(request.user, id);
  response.json({ user });
}

export async function putAvatar(request, response) {
  const userId = request.user.id;
  const user = await withAccountWrites([userId], () => setAvatar(userId, request.validated.body.mediaId));
  response.json({ user });
}

export async function deleteAvatar(request, response) {
  const userId = request.user.id;
  await withAccountWrites([userId], () => removeAvatar(userId));
  response.status(204).end();
}

export async function postPhoto(request, response) {
  const userId = request.user.id;
  const user = await withAccountWrites([userId], () => addPhoto(userId, request.validated.body.mediaId));
  response.status(201).json({ user });
}

export async function deletePhoto(request, response) {
  const userId = request.user.id;
  await withAccountWrites([userId], () => removePhoto(userId, request.validated.params.mediaId));
  response.status(204).end();
}
