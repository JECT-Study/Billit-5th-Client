import * as ImagePicker from 'expo-image-picker';

import {
  getProfileImageResizeTarget,
  pickProfileImage,
} from '@/features/settings/profileImage';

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

beforeEach(() => {
  jest.clearAllMocks();
});

it('긴 변이 512 이하인 사진은 줄이지 않는다', () => {
  expect(getProfileImageResizeTarget(512, 400)).toBeNull();
});

it('긴 변을 512로 맞춰 비율을 유지해 줄인다', () => {
  expect(getProfileImageResizeTarget(3024, 3024)).toEqual({ width: 512 });
  expect(getProfileImageResizeTarget(1000, 2000)).toEqual({ height: 512 });
});

it('갤러리는 권한 요청 없이 정사각형 편집으로 연다', async () => {
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValueOnce({ canceled: true, assets: null });

  await expect(pickProfileImage('gallery')).resolves.toEqual({
    status: 'cancelled',
  });
  expect(
    ImagePicker.requestMediaLibraryPermissionsAsync,
  ).not.toHaveBeenCalled();
  expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
    expect.objectContaining({ allowsEditing: true, aspect: [1, 1] }),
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

    await expect(pickProfileImage('camera')).resolves.toEqual({
      status: 'denied',
      canAskAgain,
    });
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  },
);
