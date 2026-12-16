import { useState } from 'react';
import { View } from 'react-native';

import { SettingsMenuSection } from '@/features/settings/components/SettingsMenuSection';
import { SettingsSwitchRow } from '@/features/settings/components/SettingsSwitchRow';
import { useNotificationSettingsQuery } from '@/features/settings/hooks/useNotificationSettingsQuery';
import { useUpdateNotificationSettingMutation } from '@/features/settings/hooks/useUpdateNotificationSettingMutation';
import type { NotificationSettingField } from '@/features/settings/notificationSettingsSchema';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { BellIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';

const CHANGE_FAILED_MESSAGE = '알림 설정을 바꾸지 못했어요. 다시 시도해주세요.';

type SettingRow = {
  field: NotificationSettingField;
  label: string;
  turnOffDescription: string;
};

const SETTING_ROWS: SettingRow[] = [
  {
    field: 'isSettlementPushEnabled',
    label: '정산 요청 알림',
    turnOffDescription: '알림을 끄면 정산 요청을\n앱에서 직접 확인해야 해요.',
  },
  {
    field: 'isReceivedPushEnabled',
    label: '‘받았어요’ 알림',
    turnOffDescription:
      '알림을 끄면 송금 확인 여부를\n앱에서 직접 확인해야 해요.',
  },
  {
    field: 'isExpensePushEnabled',
    label: '지출 등록 알림',
    turnOffDescription:
      '알림을 끄면 새로 등록된 지출을\n앱에서 직접 확인해야 해요.',
  },
];

type NotificationSettingsSectionProps = {
  onShowToast: (message: string) => void;
};

export function NotificationSettingsSection({
  onShowToast,
}: NotificationSettingsSectionProps) {
  const settingsQuery = useNotificationSettingsQuery();
  const updateMutation = useUpdateNotificationSettingMutation(() =>
    onShowToast(CHANGE_FAILED_MESSAGE),
  );
  // 팝업이 사라지는 동안 문구가 비지 않도록 닫은 뒤에도 row를 남긴다.
  const [turnOffDialog, setTurnOffDialog] = useState<{
    row: SettingRow;
    isVisible: boolean;
  } | null>(null);
  const settings = settingsQuery.data;
  const isLoadFailed = !settings && !settingsQuery.isFetching;

  function handleChange(row: SettingRow, isEnabled: boolean) {
    if (isEnabled) updateMutation.mutate({ field: row.field, isEnabled });
    else setTurnOffDialog({ row, isVisible: true });
  }

  function handleCancelTurnOff() {
    if (!turnOffDialog) return;
    setTurnOffDialog({ ...turnOffDialog, isVisible: false });
  }

  function handleConfirmTurnOff() {
    if (!turnOffDialog?.isVisible) return;
    updateMutation.mutate({ field: turnOffDialog.row.field, isEnabled: false });
    setTurnOffDialog({ ...turnOffDialog, isVisible: false });
  }

  function handleRetry() {
    void settingsQuery.refetch();
  }

  return (
    <SettingsMenuSection title="알림">
      {isLoadFailed ? (
        <View className="pr-18 h-48 flex-row items-center justify-between gap-12">
          <Text className="text-gray-6 text-label-1 shrink font-medium">
            알림 설정을 불러오지 못했어요.
          </Text>
          <Button label="다시 시도" variant="inline" onPress={handleRetry} />
        </View>
      ) : (
        SETTING_ROWS.map((row) => (
          <SettingsSwitchRow
            key={row.field}
            label={row.label}
            icon={BellIcon}
            isOn={settings?.[row.field]}
            onChange={(isOn) => handleChange(row, isOn)}
          />
        ))
      )}
      <ConfirmDialog
        visible={turnOffDialog?.isVisible ?? false}
        title="알림을 끌까요?"
        description={turnOffDialog?.row.turnOffDescription ?? ''}
        cancelLabel="취소"
        confirmLabel="끄기"
        onCancel={handleCancelTurnOff}
        onConfirm={handleConfirmTurnOff}
      />
    </SettingsMenuSection>
  );
}
