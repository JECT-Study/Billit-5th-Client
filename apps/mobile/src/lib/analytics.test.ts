import {
  logEvent,
  logScreenView,
  resetAnalyticsData,
  setAnalyticsCollectionEnabled,
} from '@react-native-firebase/analytics';

import {
  setAnalyticsEnabled,
  toScreenName,
  trackEvent,
  trackScreenView,
} from '@/lib/analytics';
import { getTelemetryEnvironment } from '@/lib/telemetry';

const mockAnalytics = { name: 'analytics' };

jest.mock('@react-native-firebase/analytics', () => ({
  getAnalytics: jest.fn(() => mockAnalytics),
  logEvent: jest.fn(),
  logScreenView: jest.fn(() => Promise.resolve()),
  resetAnalyticsData: jest.fn(() => Promise.resolve()),
  setAnalyticsCollectionEnabled: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/telemetry', () => ({ getTelemetryEnvironment: jest.fn() }));

describe('analytics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getTelemetryEnvironment).mockReturnValue('preview');
  });

  describe('동의해서 켜면', () => {
    beforeEach(() => setAnalyticsEnabled(true));

    it('수집을 켠다', () => {
      expect(setAnalyticsCollectionEnabled).toHaveBeenCalledWith(
        mockAnalytics,
        true,
      );
    });

    it('이벤트를 파라미터와 함께 기록한다', () => {
      trackEvent('start_expense', { entry_method: 'receipt' });

      expect(logEvent).toHaveBeenCalledWith(mockAnalytics, 'start_expense', {
        entry_method: 'receipt',
      });
    });

    it('화면 이름을 기록한다', () => {
      trackScreenView('/trips/[tripId]');

      expect(logScreenView).toHaveBeenCalledWith(mockAnalytics, {
        screen_name: '/trips/[tripId]',
        screen_class: '/trips/[tripId]',
      });
    });
  });

  it('끄면 기기에 남은 수집 설정도 끄고 이벤트와 화면을 기록하지 않는다', () => {
    setAnalyticsEnabled(true);
    setAnalyticsEnabled(false);
    trackEvent('create_trip', { participant_count: 4 });
    trackScreenView('/trips');

    expect(setAnalyticsCollectionEnabled).toHaveBeenLastCalledWith(
      mockAnalytics,
      false,
    );
    expect(logEvent).not.toHaveBeenCalled();
    expect(logScreenView).not.toHaveBeenCalled();
  });

  it('수집하다가 끄면 기기의 분석 데이터를 초기화한다', () => {
    setAnalyticsEnabled(true);
    setAnalyticsEnabled(false);

    expect(resetAnalyticsData).toHaveBeenCalledTimes(1);
    expect(resetAnalyticsData).toHaveBeenCalledWith(mockAnalytics);
  });

  it('이미 꺼져 있으면 다시 꺼도 초기화하지 않는다', () => {
    setAnalyticsEnabled(false);
    jest.clearAllMocks();

    setAnalyticsEnabled(false);

    expect(resetAnalyticsData).not.toHaveBeenCalled();
  });

  it('수집 대상 채널이 아니면 동의해도 켜지 않는다', () => {
    setAnalyticsEnabled(false);
    jest.clearAllMocks();
    jest.mocked(getTelemetryEnvironment).mockReturnValue(null);

    setAnalyticsEnabled(true);
    trackEvent('create_trip', { participant_count: 4 });
    trackScreenView('/trips');

    expect(setAnalyticsCollectionEnabled).not.toHaveBeenCalled();
    expect(logEvent).not.toHaveBeenCalled();
    expect(logScreenView).not.toHaveBeenCalled();
  });

  describe('toScreenName', () => {
    it('라우트 그룹을 빼고 동적 경로는 패턴 그대로 남긴다', () => {
      expect(
        toScreenName(['(flows)', 'trips', '[tripId]', 'expenses', 'new']),
      ).toBe('/trips/[tripId]/expenses/new');
    });

    it('그룹만 있으면 루트로 기록한다', () => {
      expect(toScreenName(['(tabs)'])).toBe('/');
    });
  });
});
