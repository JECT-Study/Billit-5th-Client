import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';

import type { Me } from '@/features/settings/meSchema';
import type { NotificationSettings } from '@/features/settings/notificationSettingsSchema';
import type { OptionalConsents } from '@/features/settings/optionalConsentsSchema';
import type { UpdateOptionalConsentsRequest } from '@/features/settings/services/optionalConsentsApi';
import { apiClient } from '@/lib/api';
import { parseRequestBody, toApiError, toResponse } from '@/mocks/mockHttp';

const mePath = '/api/v1/me';
const notificationSettingsPath = `${mePath}/notification-settings`;
const optionalConsentsPath = `${mePath}/optional-consents`;

const mockMe: Me = {
  memberId: 'member-1',
  nickname: '민서',
  profileImageUrl: null,
  socialProvider: 'KAKAO',
};

let mockNotificationSettings: NotificationSettings = {
  isSettlementPushEnabled: true,
  isReceivedPushEnabled: true,
  isExpensePushEnabled: true,
};

let mockOptionalConsents: OptionalConsents = {
  isOverseasTransferAgreed: false,
  isUsageAnalyticsAgreed: false,
  isErrorAnalyticsAgreed: false,
};

const userMockAdapter: AxiosAdapter = async (config) =>
  toResponse(config, { data: mockMe });

const notificationSettingsMockAdapter: AxiosAdapter = async (config) => {
  if (config.method?.toLowerCase() === 'patch') {
    mockNotificationSettings = {
      ...mockNotificationSettings,
      ...parseRequestBody<Partial<NotificationSettings>>(config.data),
    };
  }
  return toResponse(config, { data: mockNotificationSettings });
};

const optionalConsentsMockAdapter: AxiosAdapter = async (config) => {
  if (config.method?.toLowerCase() === 'patch') {
    const { platform, appVersion, ...changes } =
      parseRequestBody<UpdateOptionalConsentsRequest>(config.data);
    if (!platform || !appVersion) {
      throw toApiError(
        config,
        400,
        'COMMON_INVALID_REQUEST',
        '요청 값을 확인해주세요.',
      );
    }
    mockOptionalConsents = { ...mockOptionalConsents, ...changes };
  }
  return toResponse(config, { data: mockOptionalConsents });
};

function getMockAdapter({ url, method }: InternalAxiosRequestConfig) {
  const normalizedMethod = method?.toLowerCase();
  if (url === mePath && normalizedMethod === 'get') return userMockAdapter;
  if (
    url === notificationSettingsPath &&
    (normalizedMethod === 'get' || normalizedMethod === 'patch')
  ) {
    return notificationSettingsMockAdapter;
  }
  if (
    url === optionalConsentsPath &&
    (normalizedMethod === 'get' || normalizedMethod === 'patch')
  ) {
    return optionalConsentsMockAdapter;
  }
  return null;
}

let isEnabled = false;

export function enableUserApiMocking() {
  if (isEnabled) return;

  apiClient.interceptors.request.use((config) => {
    const adapter = getMockAdapter(config);
    if (adapter) config.adapter = adapter;
    return config;
  });
  isEnabled = true;
}
