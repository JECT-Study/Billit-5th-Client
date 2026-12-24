import {
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { NotificationSettingsSection } from './NotificationSettingsSection';
import { SettingsSwitchRow } from './SettingsSwitchRow';
import { useNotificationSettingsQuery } from '@/features/settings/hooks/useNotificationSettingsQuery';
import { useUpdateNotificationSettingMutation } from '@/features/settings/hooks/useUpdateNotificationSettingMutation';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Switch } from '@/shared/ui/Switch';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: jest.fn(),
}));
jest.mock('@/features/settings/hooks/useNotificationSettingsQuery', () => ({
  useNotificationSettingsQuery: jest.fn(),
}));
jest.mock(
  '@/features/settings/hooks/useUpdateNotificationSettingMutation',
  () => ({ useUpdateNotificationSettingMutation: jest.fn() }),
);

type ElementProps = { children?: ReactNode; [key: string]: unknown };

function collectElements(node: ReactNode): ReactElement<ElementProps>[] {
  if (Array.isArray(node)) return node.flatMap(collectElements);
  if (!isValidElement<ElementProps>(node)) return [];
  return [node, ...collectElements(node.props.children)];
}

const mutate = jest.fn();
const refetch = jest.fn();
let dialogField: unknown;

function render() {
  const elements = collectElements(
    NotificationSettingsSection({ onShowToast: jest.fn() }),
  );
  return {
    rows: elements
      .filter(({ type }) => type === SettingsSwitchRow)
      .map(({ props }) => props as Parameters<typeof SettingsSwitchRow>[0]),
    dialog: elements.find(({ type }) => type === ConfirmDialog)
      ?.props as Parameters<typeof ConfirmDialog>[0],
    retryButton: elements.find(({ type }) => type === Button)?.props as
      Parameters<typeof Button>[0] | undefined,
  };
}

function mockQuery(query: object) {
  jest
    .mocked(useNotificationSettingsQuery)
    .mockReturnValue({ refetch, ...query } as never);
}

beforeEach(() => {
  jest.resetAllMocks();
  dialogField = null;
  jest
    .mocked(useState)
    .mockImplementation((() => [
      dialogField,
      (value: unknown) => (dialogField = value),
    ]) as never);
  jest
    .mocked(useUpdateNotificationSettingMutation)
    .mockReturnValue({ mutate } as never);
  mockQuery({
    isFetching: false,
    data: {
      isSettlementPushEnabled: true,
      isReceivedPushEnabled: false,
      isExpensePushEnabled: true,
    },
  });
});

it('서버 값대로 알림 3개를 보여준다', () => {
  expect(render().rows.map(({ label, isOn }) => [label, isOn])).toEqual([
    ['정산 요청 알림', true],
    ['‘받았어요’ 알림', false],
    ['지출 등록 알림', true],
  ]);
});

it('켤 때는 확인 없이 바로 바꾼다', () => {
  render().rows[1]?.onChange(true);

  expect(mutate).toHaveBeenCalledWith({
    field: 'isReceivedPushEnabled',
    isEnabled: true,
  });
  expect(render().dialog.visible).toBe(false);
});

it('끌 때는 팝업에서 확인한 뒤에 바꾼다', () => {
  render().rows[0]?.onChange(false);
  expect(mutate).not.toHaveBeenCalled();
  expect(render().dialog.visible).toBe(true);

  render().dialog.onConfirm?.();
  expect(mutate).toHaveBeenCalledWith({
    field: 'isSettlementPushEnabled',
    isEnabled: false,
  });
  expect(render().dialog.visible).toBe(false);
});

it.each([
  [0, '알림을 끄면 정산 요청을\n앱에서 직접 확인해야 해요.'],
  [1, '알림을 끄면 송금 확인 여부를\n앱에서 직접 확인해야 해요.'],
  [2, '알림을 끄면 새로 등록된 지출을\n앱에서 직접 확인해야 해요.'],
])(
  '%i번째 알림을 끌 때 맞는 설명을 닫힐 때까지 보여준다',
  (index, description) => {
    render().rows[index]?.onChange(false);
    expect(render().dialog.description).toBe(description);

    render().dialog.onCancel();
    expect(render().dialog).toMatchObject({ visible: false, description });
  },
);

it('팝업을 취소하면 바꾸지 않는다', () => {
  render().rows[0]?.onChange(false);
  render().dialog.onCancel();

  expect(mutate).not.toHaveBeenCalled();
  expect(render().dialog.visible).toBe(false);
});

it('조회 중에는 값을 정하지 않는다', () => {
  mockQuery({ isFetching: true, data: undefined });

  expect(render().rows.map(({ isOn }) => isOn)).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
});

it('조회에 실패하면 토글 대신 다시 시도 버튼을 보여준다', () => {
  mockQuery({ isFetching: false, data: undefined });
  const { rows, retryButton } = render();

  expect(rows).toHaveLength(0);
  retryButton?.onPress();
  expect(refetch).toHaveBeenCalledTimes(1);
});

describe('SettingsSwitchRow', () => {
  function renderRow(isOn: boolean | undefined) {
    const onChange = jest.fn();
    const row = SettingsSwitchRow({
      label: '지출 등록 알림',
      icon: () => null,
      isOn,
      onChange,
    });
    return {
      onChange,
      row,
      types: collectElements(row).map(({ type }) => type),
    };
  }

  it('켜짐 상태를 알리고 누르면 반대 값을 넘긴다', () => {
    const { onChange, row, types } = renderRow(true);

    expect(row.props.accessibilityRole).toBe('switch');
    expect(row.props.accessibilityState).toEqual({ checked: true });
    expect(types).toContain(Switch);
    row.props.onPress();
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('값을 모르면 켜짐·꺼짐을 알리지 않고 누를 수 없다', () => {
    const { onChange, row, types } = renderRow(undefined);

    expect(row.props.disabled).toBe(true);
    expect(row.props.accessibilityState).not.toHaveProperty('checked');
    expect(types).toContain(Skeleton);
    expect(types).not.toContain(Switch);
    row.props.onPress();
    expect(onChange).not.toHaveBeenCalled();
  });
});
