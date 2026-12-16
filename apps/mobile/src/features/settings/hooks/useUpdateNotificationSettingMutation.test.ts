import {
  MutationObserver,
  QueryClient,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { useUpdateNotificationSettingMutation } from './useUpdateNotificationSettingMutation';
import { meKeys } from '@/features/settings/meKeys';
import type { NotificationSettings } from '@/features/settings/notificationSettingsSchema';
import { updateNotificationSettings } from '@/features/settings/services/notificationSettingsApi';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useRef: (initialValue: unknown) => ({ current: initialValue }),
}));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));
jest.mock('@/features/settings/services/notificationSettingsApi', () => ({
  updateNotificationSettings: jest.fn(),
}));

const allOn: NotificationSettings = {
  isSettlementPushEnabled: true,
  isReceivedPushEnabled: true,
  isExpensePushEnabled: true,
};
const onFail = jest.fn();
let queryClient: QueryClient;
let requests: {
  changes: Partial<NotificationSettings>;
  succeed: (settings: NotificationSettings) => void;
  fail: () => void;
}[];

function getSettings() {
  return queryClient.getQueryData<NotificationSettings>(
    meKeys.notificationSettings(),
  );
}

function isInvalidated() {
  return queryClient.getQueryState(meKeys.notificationSettings())
    ?.isInvalidated;
}

async function flush() {
  await new Promise<void>((resolve) => setImmediate(() => resolve()));
}

beforeEach(() => {
  jest.resetAllMocks();
  requests = [];
  queryClient = new QueryClient();
  queryClient.setQueryData(meKeys.notificationSettings(), allOn);
  jest.mocked(useQueryClient).mockReturnValue(queryClient);
  jest.mocked(useMutation).mockImplementation(
    (options) =>
      ({
        mutate: (variables: never) => {
          new MutationObserver(queryClient, options as never)
            .mutate(variables)
            .catch(() => undefined);
        },
      }) as never,
  );
  jest.mocked(updateNotificationSettings).mockImplementation(
    (changes) =>
      new Promise((resolve, reject) => {
        requests.push({
          changes,
          succeed: resolve,
          fail: () => reject(new Error('실패')),
        });
      }),
  );
});
afterEach(() => queryClient.clear());

it('응답 전에 바로 반영하고 바뀐 필드만 보낸다', async () => {
  const { mutate } = useUpdateNotificationSettingMutation(onFail);
  mutate({ field: 'isReceivedPushEnabled', isEnabled: false });
  await flush();

  expect(getSettings()).toEqual({ ...allOn, isReceivedPushEnabled: false });
  expect(requests.map(({ changes }) => changes)).toEqual([
    { isReceivedPushEnabled: false },
  ]);
});

it('실패하면 그 토글만 되돌리고 알린다', async () => {
  const { mutate } = useUpdateNotificationSettingMutation(onFail);
  mutate({ field: 'isSettlementPushEnabled', isEnabled: false });
  mutate({ field: 'isExpensePushEnabled', isEnabled: false });
  await flush();

  requests[0]?.fail();
  await flush();
  expect(getSettings()).toEqual({ ...allOn, isExpensePushEnabled: false });
  expect(onFail).toHaveBeenCalledTimes(1);
  expect(isInvalidated()).toBe(false);

  requests[1]?.succeed({ ...allOn, isExpensePushEnabled: false });
  await flush();
  expect(getSettings()).toEqual({ ...allOn, isExpensePushEnabled: false });
  expect(isInvalidated()).toBe(true);
});

it('앞 요청의 응답이 다른 토글의 최신 값을 덮지 않는다', async () => {
  const { mutate } = useUpdateNotificationSettingMutation(onFail);
  mutate({ field: 'isSettlementPushEnabled', isEnabled: false });
  mutate({ field: 'isExpensePushEnabled', isEnabled: false });
  await flush();
  requests[0]?.succeed({ ...allOn, isSettlementPushEnabled: false });
  await flush();

  expect(getSettings()).toEqual({
    ...allOn,
    isSettlementPushEnabled: false,
    isExpensePushEnabled: false,
  });
});

describe('같은 토글을 빠르게 껐다 켜면', () => {
  beforeEach(async () => {
    const { mutate } = useUpdateNotificationSettingMutation(onFail);
    mutate({ field: 'isReceivedPushEnabled', isEnabled: false });
    await flush();
    mutate({ field: 'isReceivedPushEnabled', isEnabled: true });
    await flush();
  });

  it('앞 요청이 끝난 뒤 다음 요청을 보낸다', async () => {
    expect(requests).toHaveLength(1);
    requests[0]?.succeed({ ...allOn, isReceivedPushEnabled: false });
    await flush();

    expect(requests.map(({ changes }) => changes)).toEqual([
      { isReceivedPushEnabled: false },
      { isReceivedPushEnabled: true },
    ]);
    expect(getSettings()).toEqual(allOn);
  });

  it('앞 요청이 실패해도 최신 값을 유지한다', async () => {
    requests[0]?.fail();
    await flush();

    expect(getSettings()).toEqual(allOn);
    expect(onFail).not.toHaveBeenCalled();
  });

  it('뒤 요청만 실패하면 앞 요청으로 저장된 값으로 되돌린다', async () => {
    requests[0]?.succeed({ ...allOn, isReceivedPushEnabled: false });
    await flush();
    requests[1]?.fail();
    await flush();

    expect(getSettings()).toEqual({ ...allOn, isReceivedPushEnabled: false });
    expect(onFail).toHaveBeenCalledTimes(1);
  });
});

it('껐다 켜고 다시 끈 요청이 모두 실패하면 처음 값으로 되돌린다', async () => {
  const { mutate } = useUpdateNotificationSettingMutation(onFail);
  for (const isEnabled of [false, true, false]) {
    mutate({ field: 'isReceivedPushEnabled', isEnabled });
    await flush();
  }
  for (const index of [0, 1, 2]) {
    requests[index]?.fail();
    await flush();
  }

  expect(getSettings()).toEqual(allOn);
  expect(onFail).toHaveBeenCalledTimes(1);
});
