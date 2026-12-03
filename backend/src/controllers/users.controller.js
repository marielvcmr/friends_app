import { updateProfile } from '../services/users.service.js';

export async function updateMe(request, response) {
  const user = await updateProfile(request.user.id, request.validatedBody);
  response.json({ user });
}