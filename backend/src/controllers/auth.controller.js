import * as auth from '../services/auth.service.js';
import { privateUser } from '../utils/serializers.js';

export async function register(request, response) {
  response.status(201).json(await auth.register(request.validatedBody));
}

export async function login(request, response) {
  response.json(await auth.login(request.validatedBody));
}

export function me(request, response) {
  response.json({ user: privateUser(request.user) });
}