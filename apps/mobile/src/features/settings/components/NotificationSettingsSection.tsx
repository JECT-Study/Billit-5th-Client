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

const SETTING_ROWS: { field: NotificationSettingField; label: string }[] = [
  { field: 'isSettlementPushEnabled', label: '정산 요청 알림' },
  { field: 'isReceivedPushEnabled', label: '‘받았어요’ 알림' },
  { field: 'isExpensePushEnabled', label: '지출 등록 알림' },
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
  const [fieldToTurnOff, setFieldToTurnOff] =
    useState<NotificationSettingField | null>(null);
  const settings = settingsQuery.data;
  const isLoadFailed = !settings && !settingsQuery.isFetching;

  function handleChange(field: NotificationSettingField, isEnabled: boolean) {
    if (isEnabled) updateMutation.mutate({ field, isEnabled });
    else setFieldToTurnOff(field);
  }

  function handleCancelTurnOff() {
    setFieldToTurnOff(null);
  }

  function handleConfirmTurnOff() {
    if (!fieldToTurnOff) return;
    updateMutation.mutate({ field: fieldToTurnOff, isEnabled: false });
    setFieldToTurnOff(null);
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
        SETTING_ROWS.map(({ field, label }) => (
          <SettingsSwitchRow
            key={field}
            label={label}
            icon={BellIcon}
            isOn={settings?.[field]}
            onChange={(isOn) => handleChange(field, isOn)}
          />
        ))
      )}
      <ConfirmDialog
        visible={fieldToTurnOff !== null}
        title="알림을 끌까요?"
        description={'알림을 끄면 정산 요청을\n앱에서 직접 확인해야 해요.'}
        cancelLabel="취소"
        confirmLabel="끄기"
        onCancel={handleCancelTurnOff}
        onConfirm={handleConfirmTurnOff}
      />
    </SettingsMenuSection>
  );
}
