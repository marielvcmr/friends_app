import mongoose from 'mongoose';
import { deleteObject } from '../src/clients/storage.js';
import { connectDatabase } from '../src/config/database.js';
import { readCloudinaryEnv, readEnv } from '../src/config/env.js';
import { STAGED_MEDIA_TTL_MS } from '../src/constants/media.js';
import { Media } from '../src/models/media.model.js';

try {
  const env = readEnv();
  readCloudinaryEnv();
  await connectDatabase(env.MONGODB_URI, env.DNS_SERVERS);

  const cutoff = new Date(Date.now() - STAGED_MEDIA_TTL_MS);
  const expired = { status: 'staged', createdAt: { $lte: cutoff } };
  const eligible = { $or: [{ status: 'deleting' }, expired] };
  const candidates = Media.find(eligible).select('_id').lean().cursor();

  for await (const candidate of candidates) {
    try {
      const media = await Media.findOneAndUpdate(
        { _id: candidate._id, ...eligible },
        { $set: { status: 'deleting' } },
        { returnDocument: 'after' },
      );

      if (!media) continue;

      await deleteObject(media.storageKey);
      await Media.deleteOne({ _id: media._id, status: 'deleting' });
    } catch (error) {
      console.error(`Cleanup failed for media ${candidate._id} (${error.name}).`);
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error(`Media cleanup failed (${error.name}).`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
