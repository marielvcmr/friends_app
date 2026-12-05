import { z } from 'zod';

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase();
const limit = z.coerce.number().int().min(1).max(50).default(20);

export const chatParamsSchema = z.strictObject({ id: objectId });

export const chatListSchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit,
});

export const historySchema = z.strictObject({
  before: z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/).optional(),
  limit,
});

export const readSchema = z.strictObject({ messageId: objectId });

const sendFields = {
  chatId: objectId,
  clientMessageId: z.uuid().toLowerCase(),
};

export const sendMessageSchema = z.discriminatedUnion('type', [
  z.strictObject({
    ...sendFields,
    type: z.literal('text'),
    text: z.string().trim().min(1).max(500),
  }),
  z.strictObject({
    ...sendFields,
    type: z.literal('image'),
    mediaId: objectId,
  }),
]);