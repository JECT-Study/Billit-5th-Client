import { ImageManipulator } from 'expo-image-manipulator';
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

function mockManipulator() {
  const rendered = {
    saveAsync: jest.fn().mockResolvedValue({ uri: 'file:///compressed.jpg' }),
    release: jest.fn(),
  };
  const context = {
    resize: jest.fn(),
    renderAsync: jest.fn().mockResolvedValue(rendered),
    release: jest.fn(),
  };
  jest
    .mocked(ImageManipulator.manipulate)
    .mockReturnValue(
      context as unknown as ReturnType<typeof ImageManipulator.manipulate>,
    );
  return { context, rendered };
}

function mockPickedAsset(width: number, height: number) {
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [{ uri: 'file:///original.heic', width, height }],
  } as ImagePicker.ImagePickerResult);
}

it('큰 사진은 512로 줄이고 JPEG로 저장한 파일을 돌려준다', async () => {
  const { context, rendered } = mockManipulator();
  mockPickedAsset(3024, 3024);

  await expect(pickProfileImage('gallery')).resolves.toEqual({
    status: 'picked',
    image: {
      uri: 'file:///compressed.jpg',
      mimeType: 'image/jpeg',
      fileName: 'profile.jpg',
    },
  });
  expect(ImageManipulator.manipulate).toHaveBeenCalledWith(
    'file:///original.heic',
  );
  expect(context.resize).toHaveBeenCalledWith({ width: 512 });
  expect(rendered.saveAsync).toHaveBeenCalledWith({
    format: 'jpeg',
    compress: 0.8,
  });
  expect(rendered.release).toHaveBeenCalled();
  expect(context.release).toHaveBeenCalled();
});

it('작은 사진은 줄이지 않고 JPEG로만 다시 저장한다', async () => {
  const { context, rendered } = mockManipulator();
  mockPickedAsset(400, 400);

  await expect(pickProfileImage('gallery')).resolves.toMatchObject({
    status: 'picked',
    image: { uri: 'file:///compressed.jpg', mimeType: 'image/jpeg' },
  });
  expect(context.resize).not.toHaveBeenCalled();
  expect(rendered.saveAsync).toHaveBeenCalledWith({
    format: 'jpeg',
    compress: 0.8,
  });
});
