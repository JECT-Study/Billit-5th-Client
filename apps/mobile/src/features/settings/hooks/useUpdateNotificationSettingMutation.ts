import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { registerPushToken } from '@/features/notification/services/pushTokenRegistration';
import { meKeys } from '@/features/settings/meKeys';
import type {
  NotificationSettingField,
  NotificationSettings,
} from '@/features/settings/notificationSettingsSchema';
import { updateNotificationSettings } from '@/features/settings/services/notificationSettingsApi';

type NotificationSettingChange = {
  field: NotificationSettingField;
  isEnabled: boolean;
};

const mutationKey = meKeys.notificationSettings();

export function useUpdateNotificationSettingMutation(onFail: () => void) {
  const queryClient = useQueryClient();
  // 화면에 먼저 반영한 값이 아니라 서버에 저장된 값으로 되돌리기 위해 따로 둔다.
  const savedRef = useRef<Partial<NotificationSettings>>({});

  function applySetting(field: NotificationSettingField, isEnabled: boolean) {
    queryClient.setQueryData<NotificationSettings>(
      meKeys.notificationSettings(),
      (settings) => settings && { ...settings, [field]: isEnabled },
    );
  }

  function hasNewerChange(field: NotificationSettingField) {
    return (
      queryClient.isMutating({
        mutationKey,
        predicate: (mutation) =>
          (mutation.state.variables as NotificationSettingChange).field ===
          field,
      }) > 1
    );
  }

  return useMutation({
    mutationKey,
    // 같은 토글을 빠르게 바꿔도 마지막에 누른 값이 서버에 남도록 순서대로 보낸다.
    scope: { id: mutationKey.join('/') },
    mutationFn: ({ field, isEnabled }: NotificationSettingChange) =>
      updateNotificationSettings({ [field]: isEnabled }),
    onMutate: async ({ field, isEnabled }) => {
      savedRef.current[field] ??=
        queryClient.getQueryData<NotificationSettings>(
          meKeys.notificationSettings(),
        )?.[field];
      applySetting(field, isEnabled);
      // 변경 전에 시작한 조회가 늦게 끝나 새 값을 덮지 않게 한다.
      await queryClient.cancelQueries({
        queryKey: meKeys.notificationSettings(),
      });
    },
    onSuccess: (settings, { field }) => {
      savedRef.current[field] = settings[field];
      // 모두 껐을 때 지워진 토큰을 다시 등록한다.
      if (settings[field]) void registerPushToken();
    },
    onError: (_error, { field }) => {
      const isSavedOn = savedRef.current[field];
      if (hasNewerChange(field)) return;
      if (isSavedOn !== undefined) applySetting(field, isSavedOn);
      onFail();
    },
    onSettled: (_settings, _error, { field }) => {
      if (!hasNewerChange(field)) delete savedRef.current[field];
      if (queryClient.isMutating({ mutationKey }) > 1) return;
      void queryClient.invalidateQueries({
        queryKey: meKeys.notificationSettings(),
      });
    },
  });
}
