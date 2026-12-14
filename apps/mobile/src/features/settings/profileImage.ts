import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import type { ProfileImage } from '@/features/settings/services/meApi';
import type { ImageSource } from '@/shared/ui/ImageSourceDialog';

export type PickProfileImageResult =
  | { status: 'picked'; image: ProfileImage }
  | { status: 'cancelled' }
  | { status: 'denied'; canAskAgain: boolean };

// 32px 아바타로만 보이므로 작게 줄여 서버 상한(5MB)과 형식 제한(JPEG·PNG·WebP)을 미리 맞춘다.
const PROFILE_IMAGE_MAX_EDGE = 512;
const PROFILE_IMAGE_JPEG_QUALITY = 0.8;

export function getProfileImageResizeTarget(width: number, height: number) {
  if (Math.max(width, height) <= PROFILE_IMAGE_MAX_EDGE) return null;
  return width >= height
    ? { width: PROFILE_IMAGE_MAX_EDGE }
    : { height: PROFILE_IMAGE_MAX_EDGE };
}

async function compressProfileImage(
  asset: ImagePicker.ImagePickerAsset,
): Promise<ProfileImage> {
  const context = ImageManipulator.manipulate(asset.uri);
  const target = getProfileImageResizeTarget(asset.width, asset.height);
  if (target) context.resize(target);
  const rendered = await context.renderAsync();
  try {
    const saved = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: PROFILE_IMAGE_JPEG_QUALITY,
    });
    return { uri: saved.uri, mimeType: 'image/jpeg', fileName: 'profile.jpg' };
  } finally {
    rendered.release();
    context.release();
  }
}

export async function pickProfileImage(
  source: ImageSource,
): Promise<PickProfileImageResult> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { status: 'denied', canAskAgain: permission.canAskAgain };
    }
  }
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { status: 'cancelled' };
  return { status: 'picked', image: await compressProfileImage(asset) };
}
