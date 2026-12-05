import { z } from 'zod';

const mediaId = z.string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Expected a MongoDB ObjectId')
  .toLowerCase();

export const uploadMediaSchema = z.discriminatedUnion('purpose', [
  z.strictObject({ purpose: z.enum(['avatar', 'profile', 'post']) }),
  z.strictObject({ purpose: z.literal('chat'), chatId: mediaId }),
]);

export const attachMediaSchema = z.strictObject({ mediaId });
export const mediaParamsSchema = z.strictObject({ mediaId });