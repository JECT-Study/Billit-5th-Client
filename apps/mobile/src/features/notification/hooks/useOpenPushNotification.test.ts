import { router } from 'expo-router';
import { useEffect } from 'react';

import { useOpenPushNotification } from './useOpenPushNotification';
import { notifySessionExpired } from '@/features/auth/services/sessionEvents';
import { useReadNotificationMutation } from '@/features/notification/hooks/useReadNotificationMutation';
import { claimPush } from '@/features/notification/services/handledPushStorage';
import { isSignedIn } from '@/features/notification/services/notificationSession';
import {
  addPushResponseListener,
  takeLastPushResponse,
  type PushResponse,
} from '@/lib/pushNotifications';

const mockRefs: { current: unknown }[] = [];
let mockRefIndex = 0;

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useRef: (initialValue: unknown) => {
    mockRefs[mockRefIndex] ??= { current: initialValue };
    return mockRefs[mockRefIndex++];
  },
  useEffect: jest.fn(),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/notification/hooks/useReadNotificationMutation', () => ({
  useReadNotificationMutation: jest.fn(),
}));
jest.mock('@/features/notification/services/handledPushStorage', () => ({
  claimPush: jest.fn(),
}));
jest.mock('@/features/notification/services/notificationSession', () => ({
  isSignedIn: jest.fn(),
}));
jest.mock('@/lib/pushNotifications', () => ({
  addPushResponseListener: jest.fn(),
  takeLastPushResponse: jest.fn(),
}));

const read = jest.fn();
let tapPush: (response: PushResponse) => void;
let previousDeps: (readonly unknown[] | undefined)[];
let cleanUps: (() => void)[];

function TestComponent(isInTabs: boolean) {
  mockRefIndex = 0;
  let effectIndex = 0;
  jest.mocked(useEffect).mockImplementation((effect, deps) => {
    const index = effectIndex++;
    const previous = previousDeps[index];
    const isSame =
      deps !== undefined &&
      previous !== undefined &&
      deps.every((dep, depIndex) => dep === previous[depIndex]);
    previousDeps[index] = deps;
    if (isSame) return;
    const cleanUp = effect();
    if (cleanUp) cleanUps.push(cleanUp);
  });
  useOpenPushNotification(isInTabs);
}

async function flush() {
  await new Promise<void>((resolve) => setImmediate(() => resolve()));
}

function createResponse(data: object, pushId = 'push-1'): PushResponse {
  return { pushId, data: { notificationId: '501', tripId: 'trip-1', ...data } };
}

const expenseResponse = createResponse({
  type: 'EXPENSE_CREATED',
  expenseId: 'expense-1',
});
const expenseHref = {
  pathname: '/trips/[tripId]/expenses/[expenseId]',
  params: { tripId: 'trip-1', expenseId: 'expense-1' },
};

beforeEach(() => {
  jest.resetAllMocks();
  mockRefs.length = 0;
  previousDeps = [];
  cleanUps = [];
  jest.mocked(useReadNotificationMutation).mockReturnValue({ read });
  jest.mocked(claimPush).mockResolvedValue(true);
  jest.mocked(isSignedIn).mockResolvedValue(true);
  jest.mocked(takeLastPushResponse).mockReturnValue(null);
  jest.mocked(addPushResponseListener).mockImplementation((listener) => {
    tapPush = listener;
    return jest.fn();
  });
});
afterEach(() => cleanUps.forEach((cleanUp) => cleanUp()));

it.each([
  [
    'SETTLEMENT_REQUESTED',
    { settlementId: 'settlement-1' },
    {
      pathname: '/my/settlement-statements/[settlementId]',
      params: { settlementId: 'settlement-1' },
    },
  ],
  [
    'TRANSFER_RECEIVED',
    { settlementId: 'settlement-1' },
    {
      pathname: '/my/settlement-statements/[settlementId]',
      params: { settlementId: 'settlement-1' },
    },
  ],
  [
    'SETTLEMENT_CANCELED',
    { settlementId: 'settlement-1' },
    {
      pathname: '/trips/[tripId]',
      params: {
        tripId: 'trip-1',
        recordTab: 'SETTLEMENT',
        settlementStatus: 'CANCELED',
      },
    },
  ],
  ['EXPENSE_CREATED', { expenseId: 'expense-1' }, expenseHref],
])('%s 푸시를 누르면 읽음 처리하고 이동한다', async (type, ids, href) => {
  TestComponent(true);
  tapPush(createResponse({ type, ...ids }));
  await flush();

  expect(read).toHaveBeenCalledWith({ notificationId: '501', isRead: false });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith(href);
});

it('꺼진 앱을 푸시로 열면 탭에 들어간 뒤 이동한다', async () => {
  jest.mocked(takeLastPushResponse).mockReturnValue(expenseResponse);
  TestComponent(false);
  await flush();
  expect(router.push).not.toHaveBeenCalled();

  TestComponent(true);
  expect(router.push).toHaveBeenCalledWith(expenseHref);

  TestComponent(false);
  TestComponent(true);
  expect(router.push).toHaveBeenCalledTimes(1);
});

it('탭 밖의 화면을 보고 있어도 바로 이동한다', async () => {
  TestComponent(true);
  TestComponent(false);
  tapPush(expenseResponse);
  await flush();

  expect(router.push).toHaveBeenCalledTimes(1);
});

it('이미 처리한 푸시면 이동하지 않는다', async () => {
  jest.mocked(claimPush).mockResolvedValue(false);
  TestComponent(true);
  tapPush(expenseResponse);
  await flush();

  expect(router.push).not.toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
});

it('로그아웃 상태에서 누른 푸시는 로그인한 뒤에도 열지 않는다', async () => {
  jest.mocked(isSignedIn).mockResolvedValue(false);
  TestComponent(false);
  tapPush(expenseResponse);
  await flush();
  jest.mocked(isSignedIn).mockResolvedValue(true);
  TestComponent(true);
  await flush();

  expect(router.push).not.toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
});

it('이동을 기다리는 동안 세션이 끝나면 버린다', async () => {
  TestComponent(false);
  tapPush(expenseResponse);
  await flush();
  notifySessionExpired();
  TestComponent(true);

  expect(router.push).not.toHaveBeenCalled();
});

it.each([
  ['모르는 종류', { type: 'MARKETING_AGREED' }],
  ['여행 ID 없음', { type: 'EXPENSE_CREATED', tripId: undefined }],
  ['문자열이 아닌 ID', { type: 'EXPENSE_CREATED', expenseId: 1 }],
])('잘못된 데이터는 무시한다: %s', async (_name, data) => {
  TestComponent(true);
  tapPush(createResponse(data));
  tapPush({ pushId: 'push-2', data: null });
  await flush();

  expect(router.push).not.toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
});
