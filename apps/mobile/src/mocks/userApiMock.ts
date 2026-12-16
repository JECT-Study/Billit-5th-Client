import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';

import type { Me } from '@/features/settings/meSchema';
import type { NotificationSettings } from '@/features/settings/notificationSettingsSchema';
import { apiClient } from '@/lib/api';
import { parseRequestBody, toResponse } from '@/mocks/mockHttp';

const mePath = '/api/v1/me';
const notificationSettingsPath = `${mePath}/notification-settings`;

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

function getMockAdapter({ url, method }: InternalAxiosRequestConfig) {
  const normalizedMethod = method?.toLowerCase();
  if (url === mePath && normalizedMethod === 'get') return userMockAdapter;
  if (
    url === notificationSettingsPath &&
    (normalizedMethod === 'get' || normalizedMethod === 'patch')
  ) {
    return notificationSettingsMockAdapter;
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
