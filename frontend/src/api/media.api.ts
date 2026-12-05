import { Platform } from 'react-native';
import { apiRequest } from './client';

export type MediaPurpose = 'avatar' | 'profile' | 'post' | 'chat';

export interface UploadedMedia {
  _id: string;
  purpose: MediaPurpose;
  mimeType: string;
  size: number;
  status: 'staged' | 'attached' | 'deleting';
}

export interface UploadMediaResponse {
  media: UploadedMedia;
}

export interface PickedImageAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  file?: Blob | null;
}

export interface UploadMediaParams {
  asset: PickedImageAsset;
  purpose: MediaPurpose;
  chatId?: string;
  token?: string | null;
}

function inferExtension(mimeType?: string | null, uri?: string): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') return 'jpg';
  const match = /\.([a-zA-Z0-9]+)(?:\?|$)/.exec(uri ?? '');
  return match ? match[1].toLowerCase() : 'jpg';
}

function inferMimeType(mimeType?: string | null, ext = 'jpg'): string {
  if (mimeType && mimeType.startsWith('image/')) {
    return mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  }
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

export async function uploadMediaApi({
  asset,
  purpose,
  chatId,
  token,
}: UploadMediaParams): Promise<UploadMediaResponse> {
  const formData = new FormData();
  formData.append('purpose', purpose);
  if (purpose === 'chat' && chatId) {
    formData.append('chatId', chatId);
  }

  const ext = inferExtension(asset.mimeType, asset.uri);
  const mimeType = inferMimeType(asset.mimeType, ext);
  const fileName = asset.fileName?.trim() || `upload-${Date.now()}.${ext}`;

  if (Platform.OS === 'web') {
    const blob =
      asset.file instanceof Blob
        ? asset.file
        : await (await fetch(asset.uri)).blob();
    formData.append('file', blob, fileName);
  } else {
    const normalizedUri =
      asset.uri.startsWith('/') ? `file://${asset.uri}` : asset.uri;
    formData.append('file', {
      uri: normalizedUri,
      name: fileName,
      type: mimeType,
    } as unknown as Blob);
  }

  return apiRequest<UploadMediaResponse>('/media', {
    method: 'POST',
    body: formData,
    auth: true,
    token,
  });
}
