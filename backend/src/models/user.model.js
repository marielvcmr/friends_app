import mongoose from 'mongoose';
import { AVATAR_COLORS, INTERESTS } from '../constants/interests.js';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    username: { type: String, required: true, trim: true, lowercase: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true },
    lastName: { type: String, required: true },
    birthDate: { type: String, required: true },
    bio: { type: String, default: '' },
    interests: [{ type: String, enum: INTERESTS }],
    avatarColor: { type: String, enum: AVATAR_COLORS, required: true },
    avatarMediaId: { type: Schema.Types.ObjectId, default: null },
    photoIds: { type: [Schema.Types.ObjectId], default: [] },
    deletingAt: { type: Date, default: null },
  },
  { timestamps: true, autoCreate: false, autoIndex: false },
);

userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ interests: 1 });

export const User = mongoose.model('User', userSchema);