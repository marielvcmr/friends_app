import { z } from 'zod';

const mediaId = z.string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Expected a MongoDB ObjectId')
  .toLowerCase();

export const uploadMediaSchema = z.strictObject({
  purpose: z.enum(['avatar', 'profile', 'post']),
});

export const attachMediaSchema = z.strictObject({ mediaId });
export const mediaParamsSchema = z.strictObject({ mediaId });