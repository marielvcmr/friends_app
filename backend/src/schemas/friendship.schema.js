import { z } from 'zod';

const objectId = z.string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Expected a MongoDB ObjectId')
  .toLowerCase();

export const sendRequestSchema = z.strictObject({
  recipientId: objectId,
});

export const friendshipParamsSchema = z.strictObject({
  id: objectId,
});

export const friendshipActionSchema = z.strictObject({
  action: z.enum(['accept', 'reject', 'cancel', 'remove']),
});

export const friendshipListSchema = z.strictObject({
  status: z.enum(['received', 'sent', 'accepted']),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});