import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

import {
  saveStatementImage,
  shareStatementImage,
} from '@/features/settlement/statement/services/statementImage';

jest.mock('expo-media-library', () => ({
  requestPermissionsAsync: jest.fn(),
  Asset: { create: jest.fn() },
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

const requestPermissions = jest.mocked(MediaLibrary.requestPermissionsAsync);
const createAsset = jest.mocked(MediaLibrary.Asset.create);
const isSharingAvailable = jest.mocked(Sharing.isAvailableAsync);
const share = jest.mocked(Sharing.shareAsync);
const IMAGE_URI = 'file:///tmp/statement.png';

function permission(granted: boolean, canAskAgain = true) {
  return { granted, canAskAgain } as Awaited<
    ReturnType<typeof MediaLibrary.requestPermissionsAsync>
  >;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('saveStatementImage', () => {
  it('쓰기 권한을 받은 뒤 캡처한 이미지를 앨범에 저장한다', async () => {
    requestPermissions.mockResolvedValue(permission(true));
    const capture = jest.fn().mockResolvedValue(IMAGE_URI);

    await expect(saveStatementImage(capture)).resolves.toBe('saved');
    expect(requestPermissions).toHaveBeenCalledWith(true);
    expect(createAsset).toHaveBeenCalledWith(IMAGE_URI);
  });

  it('다시 물어볼 수 없게 거부된 상태면 설정 안내가 필요함을 알린다', async () => {
    requestPermissions.mockResolvedValue(permission(false, false));

    await expect(saveStatementImage(jest.fn())).resolves.toBe(
      'permissionBlocked',
    );
  });

  it('권한을 거부하면 캡처하지 않고 권한 거부를 알린다', async () => {
    requestPermissions.mockResolvedValue(permission(false));
    const capture = jest.fn();

    await expect(saveStatementImage(capture)).resolves.toBe('permissionDenied');
    expect(capture).not.toHaveBeenCalled();
    expect(createAsset).not.toHaveBeenCalled();
  });

  it('캡처나 저장에 실패하면 실패를 알린다', async () => {
    requestPermissions.mockResolvedValue(permission(true));
    const capture = jest.fn().mockRejectedValue(new Error('capture'));

    await expect(saveStatementImage(capture)).resolves.toBe('failed');
  });
});

describe('shareStatementImage', () => {
  it('캡처한 이미지를 PNG로 공유한다', async () => {
    isSharingAvailable.mockResolvedValue(true);
    const capture = jest.fn().mockResolvedValue(IMAGE_URI);

    await expect(shareStatementImage(capture)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith(
      IMAGE_URI,
      expect.objectContaining({ mimeType: 'image/png' }),
    );
  });

  it('공유를 지원하지 않으면 캡처하지 않고 알린다', async () => {
    isSharingAvailable.mockResolvedValue(false);
    const capture = jest.fn();

    await expect(shareStatementImage(capture)).resolves.toBe(
      'shareUnavailable',
    );
    expect(capture).not.toHaveBeenCalled();
  });

  it('공유에 실패하면 실패를 알린다', async () => {
    isSharingAvailable.mockResolvedValue(true);
    share.mockRejectedValue(new Error('share'));

    await expect(
      shareStatementImage(jest.fn().mockResolvedValue(IMAGE_URI)),
    ).resolves.toBe('failed');
  });
});
