import mongoose from 'mongoose';
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MEDIA_PURPOSES,
} from '../constants/media.js';

const { Schema } = mongoose;

const mediaSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    purpose: { type: String, enum: MEDIA_PURPOSES, required: true },
    chatId: {
      type: Schema.Types.ObjectId,
      ref: 'Chat',
      default: null,
      required() {
        return this.purpose === 'chat';
      },
    },
    storageKey: { type: String, required: true },
    mimeType: { type: String, enum: IMAGE_TYPES, required: true },
    size: { type: Number, min: 1, max: MAX_IMAGE_BYTES, required: true },
    status: {
      type: String,
      enum: ['staged', 'attached', 'deleting'],
      default: 'staged',
      required: true,
    },
  },
  { timestamps: true, autoCreate: false, autoIndex: false },
);

mediaSchema.index({ ownerId: 1, purpose: 1 });
mediaSchema.index({ status: 1, createdAt: 1 });
mediaSchema.index({ storageKey: 1 }, { unique: true });

export const Media = mongoose.model('Media', mediaSchema, 'media');