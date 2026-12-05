import 'dotenv/config';
import { z } from 'zod';

const mongoUri = z.string().regex(/^mongodb(?:\+srv)?:\/\//);

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  HOST: z.string().min(1).default('127.0.0.1'),
  MONGODB_URI: mongoUri,
  DNS_SERVERS: z
    .string()
    .default('')
    .transform(value => value.split(',').map(server => server.trim()).filter(Boolean))
    .pipe(z.array(z.union([z.ipv4(), z.ipv6()]))),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*[smhd]$/).default('7d'),
  CORS_ORIGINS: z.string().default('')
    .transform(value => value.split(',').map(origin => origin.trim()).filter(Boolean)),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
});

export function readEnv(values = process.env) {
  const result = envSchema.safeParse(values);

  if (!result.success) {
    const fields = result.error.issues.map(issue => issue.path.join('.'));
    throw new Error(`Missing or invalid environment settings: ${fields.join(', ')}`);
  }

  return result.data;
}

const cloudinaryEnvSchema = z.object({
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1),
  CLOUDINARY_API_KEY: z.string().trim().min(1),
  CLOUDINARY_API_SECRET: z.string().trim().min(1),
});

export function readCloudinaryEnv(values = process.env) {
  const result = cloudinaryEnvSchema.safeParse(values);

  if (!result.success) {
    const fields = result.error.issues.map(issue => issue.path.join('.'));
    throw new Error(`Missing or invalid Cloudinary settings: ${fields.join(', ')}`);
  }

  return result.data;
}