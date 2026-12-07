import * as ImagePicker from 'expo-image-picker';

import {
  getReceiptResizeTarget,
  pickReceiptImage,
} from '@/features/expense/receipt/receiptImage';

jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' },
}));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

it('긴 변이 상한 이하인 사진은 줄이지 않는다', () => {
  expect(getReceiptResizeTarget(1500, 2048)).toBeNull();
});

it('긴 변 기준으로 비율을 유지해 줄인다', () => {
  expect(getReceiptResizeTarget(4032, 3024)).toEqual({ width: 2048 });
  expect(getReceiptResizeTarget(3024, 4032)).toEqual({ height: 2048 });
});

it('사진 접근 권한을 요청하지 않고 시스템 사진 선택기를 연다', async () => {
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValueOnce({ canceled: true, assets: null });
  await expect(pickReceiptImage('gallery')).resolves.toEqual({
    status: 'cancelled',
  });
  expect(
    ImagePicker.requestMediaLibraryPermissionsAsync,
  ).not.toHaveBeenCalled();
  expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
    expect.objectContaining({ mediaTypes: ['images'], selectionLimit: 1 }),
  );
});

it.each([true, false])(
  '카메라 권한 거부 시 재요청 가능 여부(%s)를 전달한다',
  async (canAskAgain) => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({
        granted: false,
        canAskAgain,
      } as ImagePicker.CameraPermissionResponse);
    await expect(pickReceiptImage('camera')).resolves.toEqual({
      status: 'denied',
      canAskAgain,
    });
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  },
);
