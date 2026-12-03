import mongoose from 'mongoose';

const { Schema } = mongoose;

// A read marker will point to a specific message and its timestamp.
const readMarkerSchema = new Schema(
  {
    messageId: { type: Schema.Types.ObjectId, required: true },
    createdAt: { type: Date, required: true },
  },
  { _id: false },
);

const chatSchema = new Schema(
  {
    friendshipId: {
      type: Schema.Types.ObjectId,
      ref: 'Friendship',
      required: true,
    },
    lastMessageId: { type: Schema.Types.ObjectId, default: null },
    lastMessageAt: { type: Date, default: null },
    readA: { type: readMarkerSchema, default: null },
    readB: { type: readMarkerSchema, default: null },
  },
  { timestamps: true, autoCreate: false, autoIndex: false },
);

// Each friendship can have only one chat, including after a rematch.
chatSchema.index({ friendshipId: 1 }, { unique: true });

export const Chat = mongoose.model('Chat', chatSchema);