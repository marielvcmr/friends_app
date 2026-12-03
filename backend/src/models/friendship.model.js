import mongoose from 'mongoose';

const { Schema } = mongoose;

const friendshipSchema = new Schema(
  {
    // These are the two participants, stored in sorted ID order.
    userA: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userB: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    // This tells us who sent the current request.
    requesterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    // The service decides which actions can move between these states.
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled', 'removed'],
      required: true,
      default: 'pending',
    },
  },
  { timestamps: true, autoCreate: false, autoIndex: false },
);

// Alice → Bob and Bob → Alice must use the same database record.
friendshipSchema.index({ userA: 1, userB: 1 }, { unique: true });

// These indexes support finding relationships from either side of the pair.
friendshipSchema.index({ userA: 1, status: 1, updatedAt: 1 });
friendshipSchema.index({ userB: 1, status: 1, updatedAt: 1 });
friendshipSchema.index({ requesterId: 1, status: 1, updatedAt: 1 });

export const Friendship = mongoose.model('Friendship', friendshipSchema);