import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import type { PickedImageAsset } from '@/api';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

export interface PickImageResult {
  asset: PickedImageAsset | null;
  error?: string;
}

export async function pickImageAsset(
  source: 'library' | 'camera'
): Promise<PickImageResult> {
  if (source === 'camera') {
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        return {
          asset: null,
          error: 'Camera permission is required to take a photo.',
        };
      }
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.length) {
      return { asset: null };
    }
    return validatePickedAsset(result.assets[0]);
  }

  if (Platform.OS !== 'web') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return {
        asset: null,
        error: 'Photo library permission is required to select an image.',
      };
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.85,
  });

  if (result.canceled || !result.assets?.length) {
    return { asset: null };
  }

  return validatePickedAsset(result.assets[0]);
}

function validatePickedAsset(
  picked: ImagePicker.ImagePickerAsset
): PickImageResult {
  if (picked.fileSize && picked.fileSize > MAX_IMAGE_BYTES) {
    return {
      asset: null,
      error: 'Image must be 5 MB or smaller.',
    };
  }

  if (
    picked.mimeType &&
    !ALLOWED_MIME_TYPES.has(picked.mimeType.toLowerCase())
  ) {
    return {
      asset: null,
      error: 'Please choose a JPEG, PNG, or WebP image.',
    };
  }

  return {
    asset: {
      uri: picked.uri,
      fileName: picked.fileName,
      mimeType: picked.mimeType,
      fileSize: picked.fileSize,
      file: (picked as unknown as { file?: Blob }).file ?? null,
    },
  };
}
