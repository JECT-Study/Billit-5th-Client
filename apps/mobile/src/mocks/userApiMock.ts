import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';

import type { Me } from '@/features/settings/meSchema';
import { apiClient } from '@/lib/api';
import { toResponse } from '@/mocks/mockHttp';

const mePath = '/api/v1/me';

const mockMe: Me = {
  memberId: 'member-1',
  nickname: '민서',
  profileImageUrl: null,
  socialProvider: 'KAKAO',
};

const userMockAdapter: AxiosAdapter = async (config) =>
  toResponse(config, { data: mockMe });

function isUserRequest(config: InternalAxiosRequestConfig) {
  return config.url === mePath && config.method?.toLowerCase() === 'get';
}

let isEnabled = false;

export function enableUserApiMocking() {
  if (isEnabled) return;

  apiClient.interceptors.request.use((config) => {
    if (isUserRequest(config)) {
      config.adapter = userMockAdapter;
    }
    return config;
  });
  isEnabled = true;
}
