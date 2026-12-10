import {
  logEvent,
  logScreenView,
  setAnalyticsCollectionEnabled,
} from '@react-native-firebase/analytics';

import {
  initAnalytics,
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
  setAnalyticsCollectionEnabled: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/telemetry', () => ({ getTelemetryEnvironment: jest.fn() }));

describe('analytics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getTelemetryEnvironment).mockReturnValue('preview');
  });

  describe('수집 대상 채널이면', () => {
    it('수집을 켠다', () => {
      initAnalytics();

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

  describe('수집 대상 채널이 아니면', () => {
    beforeEach(() => {
      jest.mocked(getTelemetryEnvironment).mockReturnValue(null);
    });

    it('수집을 켜지 않는다', () => {
      initAnalytics();

      expect(setAnalyticsCollectionEnabled).not.toHaveBeenCalled();
    });

    it('이벤트와 화면을 기록하지 않는다', () => {
      trackEvent('create_trip', { participant_count: 4 });
      trackScreenView('/trips');

      expect(logEvent).not.toHaveBeenCalled();
      expect(logScreenView).not.toHaveBeenCalled();
    });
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
