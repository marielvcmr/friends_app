import { Readable } from 'node:stream';
import { v2 as cloudinary } from 'cloudinary';
import { readCloudinaryEnv } from '../config/env.js';

const resourceType = 'image';
const deliveryType = 'authenticated';

const formats = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

let configured = false;

function getClient() {
  if (!configured) {
    const env = readCloudinaryEnv();

    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });

    configured = true;
  }

  return cloudinary;
}

export function putObject(key, buffer, mimeType) {
  const client = getClient();

  return new Promise((resolve, reject) => {
    const upload = client.uploader.upload_stream(
      {
        public_id: key,
        resource_type: resourceType,
        type: deliveryType,
        format: formats[mimeType],
        overwrite: false,
        timeout: 30_000,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      },
    );

    upload.once('error', reject);
    upload.end(buffer);
  });
}

export async function getObject(key, mimeType) {
  const client = getClient();
  const url = client.utils.private_download_url(key, formats[mimeType], {
    resource_type: resourceType,
    type: deliveryType,
    expires_at: Math.floor(Date.now() / 1000) + 60,
  });

  const response = await fetch(url, {
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error(`Cloudinary image read failed (${response.status})`);
  }

  return Readable.fromWeb(response.body);
}

export async function deleteObject(key) {
  const client = getClient();
  const { result } = await client.uploader.destroy(key, {
    resource_type: resourceType,
    type: deliveryType,
    invalidate: true,
  });

  if (result !== 'ok' && result !== 'not found') {
    throw new Error('Cloudinary did not confirm image deletion');
  }
}