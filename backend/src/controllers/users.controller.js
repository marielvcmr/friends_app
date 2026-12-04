import { exploreUsers, getUserProfile, updateProfile } from '../services/users.service.js';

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