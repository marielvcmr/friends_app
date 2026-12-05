import mongoose from 'mongoose';

const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    chatId: { type: Schema.Types.ObjectId, ref: 'Chat', required: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    clientMessageId: { type: String, required: true },
    type: { type: String, enum: ['text', 'image'], required: true },
    text: { type: String, trim: true, minlength: 1, maxlength: 500, default: null },
    mediaId: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
  },
  { timestamps: true, autoCreate: false, autoIndex: false },
);

messageSchema.index({ chatId: 1, createdAt: -1, _id: -1 });
messageSchema.index({ chatId: 1, senderId: 1, clientMessageId: 1 }, { unique: true });

export const Message = mongoose.model('Message', messageSchema);