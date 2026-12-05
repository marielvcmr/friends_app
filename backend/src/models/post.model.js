import mongoose from 'mongoose';

const { Schema } = mongoose;

const postSchema = new Schema(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, trim: true, minlength: 1, maxlength: 500, default: null },
    mediaId: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
  },
  { timestamps: true, autoCreate: false, autoIndex: false },
);

postSchema.index({ authorId: 1, createdAt: -1, _id: -1 });

postSchema.index(
  { mediaId: 1 },
  {
    unique: true,
    partialFilterExpression: { mediaId: { $type: 'objectId' } },
  },
);

export const Post = mongoose.model('Post', postSchema);