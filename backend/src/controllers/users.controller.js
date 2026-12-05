import { exploreUsers, getUserProfile, updateProfile } from '../services/users.service.js';
import {
  addPhoto,
  removeAvatar,
  removePhoto,
  setAvatar,
} from '../services/profileMedia.service.js';


export async function updateMe(request, response) {
  const user = await updateProfile(request.user.id, request.validatedBody);
  response.json({ user });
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
  const user = await setAvatar(request.user.id, request.validated.body.mediaId);
  response.json({ user });
}

export async function deleteAvatar(request, response) {
  await removeAvatar(request.user.id);
  response.status(204).end();
}

export async function postPhoto(request, response) {
  const user = await addPhoto(request.user.id, request.validated.body.mediaId);
  response.status(201).json({ user });
}

export async function deletePhoto(request, response) {
  await removePhoto(request.user.id, request.validated.params.mediaId);
  response.status(204).end();
}
