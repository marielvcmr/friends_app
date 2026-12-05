import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/database.js';
import { readEnv } from '../src/config/env.js';
import { User } from '../src/models/user.model.js';
import { finishAccountDeletion } from '../src/services/accountDeletion.service.js';

try {
  const env = readEnv();
  await connectDatabase(env.MONGODB_URI, env.DNS_SERVERS);

  const accounts = User.find({ deletingAt: { $ne: null } })
    .select('_id')
    .lean()
    .cursor();

  for await (const account of accounts) {
    try {
      await finishAccountDeletion(account._id);
    } catch (error) {
      console.error(`Account cleanup failed for ${account._id} (${error.name}).`);
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error(`Account recovery failed (${error.name}).`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}