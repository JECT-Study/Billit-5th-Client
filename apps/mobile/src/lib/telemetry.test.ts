import * as Updates from 'expo-updates';

import { getTelemetryEnvironment } from '@/lib/telemetry';

jest.mock('expo-updates', () => ({
  isEnabled: true,
  channel: 'preview',
}));

const mockedUpdates = jest.mocked(Updates) as jest.Mocked<typeof Updates> & {
  isEnabled: boolean;
  channel: string | null;
};

describe('getTelemetryEnvironment', () => {
  const isOriginalDev = __DEV__;

  beforeEach(() => {
    // @ts-expect-error 테스트에서 릴리스 빌드처럼 동작시킨다
    global.__DEV__ = false;
    mockedUpdates.isEnabled = true;
    mockedUpdates.channel = 'preview';
  });

  afterAll(() => {
    // @ts-expect-error 원래 값으로 되돌린다
    global.__DEV__ = isOriginalDev;
  });

  it.each(['preview', 'production'])('%s 채널이면 수집한다', (channel) => {
    mockedUpdates.channel = channel;

    expect(getTelemetryEnvironment()).toBe(channel);
  });

  it('development 채널이면 수집하지 않는다', () => {
    mockedUpdates.channel = 'development';

    expect(getTelemetryEnvironment()).toBeNull();
  });

  it('개발 서버에서 실행하면 수집하지 않는다', () => {
    // @ts-expect-error 개발 서버 실행을 흉내 낸다
    global.__DEV__ = true;

    expect(getTelemetryEnvironment()).toBeNull();
  });

  it('expo-updates가 꺼진 빌드면 수집하지 않는다', () => {
    mockedUpdates.isEnabled = false;

    expect(getTelemetryEnvironment()).toBeNull();
  });
});
