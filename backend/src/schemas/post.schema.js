import { z } from 'zod';

const objectId = z.string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Expected a MongoDB ObjectId')
  .toLowerCase();

const text = z.string().trim().min(1).max(500);

export const createPostSchema = z.strictObject({
  text: text.optional(),
  mediaId: objectId.optional(),
}).refine(input => input.text !== undefined || input.mediaId !== undefined, {
  message: 'Provide text or an image',
});

export const updatePostSchema = z.strictObject({
  text: text.nullable().optional(),
  mediaId: objectId.nullable().optional(),
}).refine(input => input.text !== undefined || input.mediaId !== undefined, {
  message: 'Provide a field to update',
});

export const postParamsSchema = z.strictObject({ id: objectId });

export const wallQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});