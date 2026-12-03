import { z } from 'zod';
import { passwordSchema, profileFields } from './user.schema.js';

export const registerSchema = z.strictObject({
  ...profileFields,
  bio: profileFields.bio.optional(),
  password: passwordSchema,
});

export const loginSchema = z.strictObject({
  login: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
});