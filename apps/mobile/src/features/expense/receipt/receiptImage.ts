import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import type { ReceiptImage } from '@/features/expense/receipt/services/receiptRecognitionApi';
import type { ImageSource } from '@/shared/ui/ImageSourceDialog';

export type ReceiptImageSource = ImageSource;

export type PickReceiptImageResult =
  | { status: 'picked'; image: ReceiptImage }
  | { status: 'cancelled' }
  | { status: 'denied'; canAskAgain: boolean };

// 글자를 읽을 수 있는 해상도는 남기고 업로드 시간을 줄인다. 서버 상한은 15MiB다.
const RECEIPT_MAX_EDGE = 2048;
const RECEIPT_JPEG_QUALITY = 0.8;

// 긴 변이 상한을 넘을 때만 비율을 유지해 줄인다.
export function getReceiptResizeTarget(width: number, height: number) {
  if (Math.max(width, height) <= RECEIPT_MAX_EDGE) return null;
  return width >= height
    ? { width: RECEIPT_MAX_EDGE }
    : { height: RECEIPT_MAX_EDGE };
}

// HEIC 등 기기 형식과 관계없이 JPEG로 바꿔 보낸다.
async function compressReceiptImage(
  asset: ImagePicker.ImagePickerAsset,
): Promise<ReceiptImage> {
  const context = ImageManipulator.manipulate(asset.uri);
  const target = getReceiptResizeTarget(asset.width, asset.height);
  if (target) context.resize(target);
  const rendered = await context.renderAsync();
  try {
    const saved = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: RECEIPT_JPEG_QUALITY,
    });
    return { uri: saved.uri, mimeType: 'image/jpeg', fileName: 'receipt.jpg' };
  } finally {
    rendered.release();
    context.release();
  }
}

// 갤러리는 시스템 사진 선택기를 통해 선택한 사진만 읽는다.
export async function pickReceiptImage(
  source: ReceiptImageSource,
): Promise<PickReceiptImageResult> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { status: 'denied', canAskAgain: permission.canAskAgain };
    }
  }
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: false,
    selectionLimit: 1,
    quality: 1,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { status: 'cancelled' };
  return { status: 'picked', image: await compressReceiptImage(asset) };
}
