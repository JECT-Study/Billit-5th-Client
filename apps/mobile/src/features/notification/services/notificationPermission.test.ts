import { Platform } from 'react-native';

import {
  getNotificationPermissionState,
  isNotificationTurnedOff,
  requestNotificationPermissionAfterExpenseCreated,
  requestNotificationPermissionIfNeeded,
} from './notificationPermission';
import { hasStoredSession } from '@/features/auth/services/authStorage';
import { getNotifications } from '@/features/notification/services/notificationApi';
import {
  hasCreatedExpense,
  hasRequestedPermission,
  saveExpenseCreated,
  savePermissionRequested,
} from '@/features/notification/services/notificationPermissionStorage';
import { registerPushToken } from '@/features/notification/services/pushTokenRegistration';
import {
  getNotificationPermission,
  requestNotificationPermission,
} from '@/lib/pushNotifications';

jest.mock('@/features/auth/services/authStorage', () => ({
  hasStoredSession: jest.fn(),
}));
jest.mock('@/features/notification/services/notificationApi', () => ({
  getNotifications: jest.fn(),
}));
jest.mock(
  '@/features/notification/services/notificationPermissionStorage',
  () => ({
    hasCreatedExpense: jest.fn(),
    hasRequestedPermission: jest.fn(),
    saveExpenseCreated: jest.fn(),
    savePermissionRequested: jest.fn(),
  }),
);
jest.mock('@/features/notification/services/pushTokenRegistration', () => ({
  registerPushToken: jest.fn(),
}));
jest.mock('@/lib/pushNotifications', () => ({
  getNotificationPermission: jest.fn(),
  requestNotificationPermission: jest.fn(),
}));

const initialMockApi = process.env.EXPO_PUBLIC_USE_MOCK_API;

function mockPermission(
  status: 'granted' | 'denied' | 'undetermined',
  { granted = status === 'granted', canAskAgain = true } = {},
) {
  jest
    .mocked(getNotificationPermission)
    .mockResolvedValue({ status, granted, canAskAgain } as never);
}

function mockDevice(os: 'ios' | 'android' | 'web', version: number | string) {
  jest.replaceProperty(Platform, 'OS', os as never);
  Object.defineProperty(Platform, 'Version', {
    configurable: true,
    get: () => version,
  });
}

function mockNotifications(...types: string[]) {
  jest
    .mocked(getNotifications)
    .mockResolvedValue({ data: types.map((type) => ({ type })) } as never);
}

beforeEach(() => {
  jest.resetAllMocks();
  process.env.EXPO_PUBLIC_USE_MOCK_API = 'false';
  mockDevice('ios', '18.3');
  mockPermission('undetermined');
  mockNotifications();
  jest.mocked(hasStoredSession).mockResolvedValue(true);
  jest.mocked(hasCreatedExpense).mockResolvedValue(false);
  jest.mocked(hasRequestedPermission).mockResolvedValue(false);
  jest.mocked(saveExpenseCreated).mockResolvedValue(undefined);
  jest
    .mocked(requestNotificationPermission)
    .mockResolvedValue({ status: 'granted' } as never);
});
afterEach(() => {
  jest.restoreAllMocks();
  process.env.EXPO_PUBLIC_USE_MOCK_API = initialMockApi;
});

describe('권한 상태', () => {
  it('iOS는 OS 상태를 그대로 따른다', async () => {
    // 앱을 지워도 남은 요청 기록은 보지 않는다.
    jest.mocked(hasRequestedPermission).mockResolvedValue(true);
    await expect(getNotificationPermissionState()).resolves.toBe(
      'notRequested',
    );
    mockPermission('denied', { canAskAgain: false });
    await expect(getNotificationPermissionState()).resolves.toBe('denied');
    mockPermission('granted');
    await expect(getNotificationPermissionState()).resolves.toBe('granted');
  });

  it('Android 13 이상은 요청 기록이 있어야 거부로 본다', async () => {
    mockDevice('android', 33);
    mockPermission('denied');
    await expect(getNotificationPermissionState()).resolves.toBe(
      'notRequested',
    );
    jest.mocked(hasRequestedPermission).mockResolvedValue(true);
    await expect(getNotificationPermissionState()).resolves.toBe('denied');
  });

  it('Android 13 이상에서 권한은 있지만 OS 알림을 껐으면 거부로 본다', async () => {
    mockDevice('android', 34);
    mockPermission('denied', { granted: true });
    await expect(getNotificationPermissionState()).resolves.toBe('denied');
  });

  it('Android 12 이하는 요청 기록 없이 OS 상태로 판단한다', async () => {
    mockDevice('android', 32);
    mockPermission('denied', { canAskAgain: false });
    await expect(getNotificationPermissionState()).resolves.toBe('denied');
  });
});

describe('권한 요청', () => {
  it('지출을 등록한 적이 있으면 알림을 조회하지 않고 요청한 뒤 토큰을 등록한다', async () => {
    jest.mocked(hasCreatedExpense).mockResolvedValue(true);
    await requestNotificationPermissionIfNeeded();

    expect(getNotifications).not.toHaveBeenCalled();
    expect(requestNotificationPermission).toHaveBeenCalledTimes(1);
    expect(savePermissionRequested).toHaveBeenCalledTimes(1);
    expect(registerPushToken).toHaveBeenCalledTimes(1);
  });

  it('지출을 등록하면 기록을 남긴 뒤 바로 요청한다', async () => {
    jest.mocked(saveExpenseCreated).mockImplementation(async () => {
      jest.mocked(hasCreatedExpense).mockResolvedValue(true);
    });
    await requestNotificationPermissionAfterExpenseCreated();

    expect(requestNotificationPermission).toHaveBeenCalledTimes(1);
  });

  it('지출 등록 기록을 남기지 못해도 오류를 던지지 않는다', async () => {
    jest.mocked(saveExpenseCreated).mockRejectedValue(new Error('실패'));
    await expect(
      requestNotificationPermissionAfterExpenseCreated(),
    ).resolves.toBeUndefined();
  });

  it('지출 등록 알림을 받았으면 요청한다', async () => {
    mockNotifications('SETTLEMENT_REQUESTED', 'EXPENSE_CREATED');
    await requestNotificationPermissionIfNeeded();

    expect(requestNotificationPermission).toHaveBeenCalledTimes(1);
  });

  it('두 조건에 모두 해당하지 않으면 요청하지 않는다', async () => {
    mockNotifications('SETTLEMENT_REQUESTED', 'SETTLEMENT_CANCELED');
    await requestNotificationPermissionIfNeeded();

    expect(requestNotificationPermission).not.toHaveBeenCalled();
    expect(savePermissionRequested).not.toHaveBeenCalled();
  });

  it.each(['granted', 'denied'] as const)(
    '이미 %s면 알림을 조회하거나 요청하지 않는다',
    async (status) => {
      jest.mocked(hasCreatedExpense).mockResolvedValue(true);
      mockPermission(status);
      await requestNotificationPermissionIfNeeded();

      expect(getNotifications).not.toHaveBeenCalled();
      expect(requestNotificationPermission).not.toHaveBeenCalled();
    },
  );

  it('Android에서 이미 요청한 기기면 다시 묻지 않는다', async () => {
    mockDevice('android', 33);
    mockPermission('denied');
    jest.mocked(hasCreatedExpense).mockResolvedValue(true);
    jest.mocked(hasRequestedPermission).mockResolvedValue(true);
    await requestNotificationPermissionIfNeeded();

    expect(getNotifications).not.toHaveBeenCalled();
    expect(requestNotificationPermission).not.toHaveBeenCalled();
  });

  it('로그아웃 상태와 웹에서는 확인하지 않는다', async () => {
    jest.mocked(hasStoredSession).mockResolvedValue(false);
    await requestNotificationPermissionIfNeeded();
    jest.mocked(hasStoredSession).mockResolvedValue(true);
    mockDevice('web', 0);
    await requestNotificationPermissionIfNeeded();

    expect(getNotificationPermission).not.toHaveBeenCalled();
  });

  it('거부하면 기록만 남기고 토큰을 등록하지 않는다', async () => {
    jest.mocked(hasCreatedExpense).mockResolvedValue(true);
    jest
      .mocked(requestNotificationPermission)
      .mockResolvedValue({ status: 'denied' } as never);
    await requestNotificationPermissionIfNeeded();

    expect(savePermissionRequested).toHaveBeenCalledTimes(1);
    expect(registerPushToken).not.toHaveBeenCalled();
  });

  it('동시에 여러 번 불려도 한 번만 묻는다', async () => {
    jest.mocked(hasCreatedExpense).mockResolvedValue(true);
    await Promise.all([
      requestNotificationPermissionIfNeeded(),
      requestNotificationPermissionIfNeeded(),
    ]);

    expect(requestNotificationPermission).toHaveBeenCalledTimes(1);
  });

  it('알림 조회에 실패하면 묻지 않고 다음에 다시 확인한다', async () => {
    jest.mocked(getNotifications).mockRejectedValueOnce(new Error('실패'));
    await expect(
      requestNotificationPermissionIfNeeded(),
    ).resolves.toBeUndefined();
    expect(requestNotificationPermission).not.toHaveBeenCalled();

    mockNotifications('EXPENSE_CREATED');
    await requestNotificationPermissionIfNeeded();
    expect(requestNotificationPermission).toHaveBeenCalledTimes(1);
  });
});

describe('기기 알림 꺼짐', () => {
  it('거부했을 때만 꺼짐으로 본다', async () => {
    await expect(isNotificationTurnedOff()).resolves.toBe(false);
    mockPermission('granted');
    await expect(isNotificationTurnedOff()).resolves.toBe(false);
    mockPermission('denied');
    await expect(isNotificationTurnedOff()).resolves.toBe(true);
  });

  it('웹에서는 확인하지 않는다', async () => {
    mockDevice('web', 0);
    await expect(isNotificationTurnedOff()).resolves.toBe(false);
    expect(getNotificationPermission).not.toHaveBeenCalled();
  });

  it('권한 창이 떠 있으면 답한 뒤의 상태로 판단한다', async () => {
    let answer = () => {};
    jest.mocked(hasCreatedExpense).mockResolvedValue(true);
    jest.mocked(requestNotificationPermission).mockReturnValue(
      new Promise((resolve) => {
        answer = () => resolve({ status: 'denied' } as never);
      }),
    );
    const request = requestNotificationPermissionIfNeeded();
    await new Promise<void>((resolve) => setImmediate(() => resolve()));
    const result = isNotificationTurnedOff();

    mockPermission('denied');
    answer();
    await request;
    await expect(result).resolves.toBe(true);
  });
});
