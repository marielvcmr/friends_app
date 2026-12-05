import type { AvatarColorKey } from '@/styles/theme';
import { apiRequest } from './client';

export interface PrivateUser {
  _id: string;
  username: string;
  email: string;
  name: string;
  lastName: string;
  birthDate: string;
  age: number;
  bio: string;
  interests: string[];
  avatarColor: AvatarColorKey;
  avatarMediaId: string | null;
  photoIds: string[];
}

export interface AuthResponse {
  token: string;
  user: PrivateUser;
}

export interface LoginPayload {
  login: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  name: string;
  lastName: string;
  birthDate: string;
  bio?: string;
  interests: string[];
  avatarColor: AvatarColorKey;
}

export function loginApi(payload: LoginPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export function registerApi(payload: RegisterPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export function getMeApi(token?: string): Promise<{ user: PrivateUser }> {
  return apiRequest<{ user: PrivateUser }>('/auth/me', {
    method: 'GET',
    auth: true,
    token,
  });
}
