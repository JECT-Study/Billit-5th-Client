import * as Updates from 'expo-updates';

import { canChangeProfileImage } from '@/features/settings/canChangeProfileImage';

jest.mock('expo-updates', () => ({ channel: null }));

const mockedUpdates = jest.mocked(Updates) as jest.Mocked<typeof Updates> & {
  channel: string | null;
};

describe('canChangeProfileImage', () => {
  const isOriginalDev = __DEV__;

  beforeEach(() => {
    // @ts-expect-error 테스트에서 릴리스 빌드처럼 동작시킨다
    global.__DEV__ = false;
    mockedUpdates.channel = null;
  });

  afterAll(() => {
    // @ts-expect-error 원래 값으로 되돌린다
    global.__DEV__ = isOriginalDev;
  });

  it('개발 서버에서는 true', () => {
    // @ts-expect-error 개발 서버처럼 동작시킨다
    global.__DEV__ = true;

    expect(canChangeProfileImage()).toBe(true);
  });

  it('preview 채널이면 true', () => {
    mockedUpdates.channel = 'preview';

    expect(canChangeProfileImage()).toBe(true);
  });

  it('production 채널이면 false', () => {
    mockedUpdates.channel = 'production';

    expect(canChangeProfileImage()).toBe(false);
  });

  it('채널이 없으면 false', () => {
    expect(canChangeProfileImage()).toBe(false);
  });
});
