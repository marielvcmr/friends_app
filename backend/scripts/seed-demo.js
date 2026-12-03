import mongoose from 'mongoose';
import { readEnv } from '../src/config/env.js';
import { connectDatabase } from '../src/config/database.js';
import { registerSchema } from '../src/schemas/auth.schema.js';
import { register } from '../src/services/auth.service.js';

const profiles = [
  ['alice', 'Alice', ['music', 'reading']],
  ['bob', 'Bob', ['gaming', 'movies']],
  ['carla', 'Carla', ['art', 'photography']],
  ['diego', 'Diego', ['sports', 'fitness']],
  ['elena', 'Elena', ['travel', 'cooking']],
  ['felix', 'Felix', ['tech', 'languages']],
];

try {
  const env = readEnv();
  const accounts = profiles.map(([username, name, interests]) =>
    registerSchema.parse({
      username: `demo_${username}`,
      email: `demo_${username}@example.com`,
      password: process.env.DEMO_USER_PASSWORD,
      name,
      lastName: 'Demo',
      birthDate: '2000-01-01',
      interests,
      avatarColor: 'purple',
    }),
  );

  await connectDatabase(env.MONGODB_URI, env.DNS_SERVERS);

  for (const account of accounts) {
    try {
      await register(account);
      console.log(`Created ${account.username}`);
    } catch (error) {
      if (error.code !== 'CONFLICT') throw error;
      console.log(`Skipped ${account.username} because its username or email is in use`);
    }
  }
} catch (error) {
  console.error(`Demo seed failed (${error.name}). Check the database and demo password settings.`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}