import { router, useLocalSearchParams } from 'expo-router';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { TripJoinScreen } from '@/features/trip/invitation/screens/TripJoinScreen';
import { getTripJoinErrorResult } from '@/features/trip/invitation/tripJoin';

jest.setTimeout(20_000);

const mockMutateAsync = jest.fn();

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canDismiss: jest.fn(),
    dismissTo: jest.fn(),
    replace: jest.fn(),
  },
  useLocalSearchParams: jest.fn(),
}));
jest.mock('@/features/trip/invitation/hooks/useJoinTripMutation', () => ({
  useJoinTripMutation: () => ({
    isPending: false,
    mutateAsync: mockMutateAsync,
  }),
}));
jest.mock('@/features/trip/invitation/tripJoin', () => ({
  getTripJoinErrorResult: jest.fn(),
}));
jest.mock('@/shared/ui/GradientText', () => ({ GradientText: () => null }));
jest.mock('@/shared/ui/Toast', () => ({ Toast: () => null }));

let screen: ReactTestRenderer;

async function renderScreen(inviteCode?: string) {
  jest
    .mocked(useLocalSearchParams)
    .mockReturnValue(inviteCode ? { inviteCode } : {});
  await act(async () => {
    screen = create(<TripJoinScreen />);
  });
}

async function submitNickname() {
  await act(async () => {
    screen.root
      .find((node) => node.props.label === '닉네임' && node.props.onChangeText)
      .props.onChangeText('다나');
  });
  await act(async () => {
    await screen.root
      .find(
        (node) => node.props.label === '이 여행 참여하기' && node.props.onPress,
      )
      .props.onPress();
  });
}

async function dismissToast() {
  await act(async () => {
    screen.root.find((node) => node.props.onDismiss).props.onDismiss();
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(router.canDismiss).mockReturnValue(true);
  mockMutateAsync.mockResolvedValue(undefined);
});

afterEach(() => {
  act(() => screen.unmount());
});

it('참여하면 기존 목록으로 돌아간다', async () => {
  await renderScreen('A7K2PQ');
  await submitNickname();

  expect(mockMutateAsync).toHaveBeenCalledWith({
    inviteCode: 'A7K2PQ',
    tripNickname: '다나',
  });
  expect(router.dismissTo).toHaveBeenCalledWith('/trips');
  expect(router.replace).not.toHaveBeenCalled();
});

it('돌아갈 화면이 없을 때 참여하면 목록으로 교체한다', async () => {
  jest.mocked(router.canDismiss).mockReturnValue(false);
  await renderScreen('A7K2PQ');
  await submitNickname();

  expect(router.replace).toHaveBeenCalledWith('/trips');
  expect(router.dismissTo).not.toHaveBeenCalled();
});

it('초대 코드가 없으면 참여를 요청하지 않고 목록으로 돌아간다', async () => {
  await renderScreen();
  await submitNickname();

  expect(mockMutateAsync).not.toHaveBeenCalled();
  expect(router.dismissTo).toHaveBeenCalledWith('/trips');
});

it.each([
  { shouldLeave: true, callCount: 1 },
  { shouldLeave: false, callCount: 0 },
])(
  '참여에 실패하면 토스트가 닫힌 뒤 shouldLeave($shouldLeave)일 때만 나간다',
  async ({ shouldLeave, callCount }) => {
    mockMutateAsync.mockRejectedValue(new Error('참여 실패'));
    jest.mocked(getTripJoinErrorResult).mockReturnValue({
      message: '참여 실패',
      shouldLeave,
      isNicknameError: false,
    });
    await renderScreen('A7K2PQ');
    await submitNickname();
    expect(router.dismissTo).not.toHaveBeenCalled();

    await dismissToast();

    expect(router.dismissTo).toHaveBeenCalledTimes(callCount);
    expect(router.replace).not.toHaveBeenCalled();
  },
);
