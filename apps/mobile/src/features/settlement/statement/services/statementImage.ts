import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

export type StatementImageResult =
  | 'saved'
  | 'shared'
  | 'permissionDenied'
  | 'permissionBlocked'
  | 'shareUnavailable'
  | 'failed';

type CaptureStatement = () => Promise<string>;

export async function saveStatementImage(
  capture: CaptureStatement,
): Promise<StatementImageResult> {
  try {
    const permission = await MediaLibrary.requestPermissionsAsync(true);
    if (!permission.granted) {
      return permission.canAskAgain ? 'permissionDenied' : 'permissionBlocked';
    }
    const uri = await capture();
    await MediaLibrary.Asset.create(uri);
    return 'saved';
  } catch {
    return 'failed';
  }
}

export async function shareStatementImage(
  capture: CaptureStatement,
): Promise<StatementImageResult> {
  try {
    if (!(await Sharing.isAvailableAsync())) return 'shareUnavailable';
    const uri = await capture();
    await Sharing.shareAsync(uri, {
      mimeType: 'image/png',
      UTI: 'public.png',
      dialogTitle: '정산서 공유',
    });
    return 'shared';
  } catch {
    return 'failed';
  }
}
