import { useState } from 'react';
import { View } from 'react-native';

import {
  triggerFatalError,
  triggerUnhandledRejection,
} from '@/features/settings/services/sentryTestErrors';
import { getTelemetryEnvironment } from '@/lib/telemetry';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Text } from '@/shared/ui/Text';

// 실기기에서 전역 오류 경로를 확인하기 위한 테스트용이라 production에는 두지 않는다.
export function SentryTestSection() {
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);

  if (getTelemetryEnvironment() !== 'preview') return null;

  function handlePressRejection() {
    triggerUnhandledRejection();
  }

  function handleConfirmFatal() {
    setIsConfirmVisible(false);
    triggerFatalError();
  }

  return (
    <View className="mt-40 gap-12 px-6">
      <Text className="text-gray-6 text-label-1 font-medium">
        Sentry 테스트 (preview 전용)
      </Text>
      <Button
        label="처리되지 않은 Promise 오류"
        variant="light"
        size="compact"
        onPress={handlePressRejection}
      />
      <Button
        label="앱 종료 오류"
        variant="light"
        size="compact"
        onPress={() => setIsConfirmVisible(true)}
      />
      <ConfirmDialog
        visible={isConfirmVisible}
        title="앱이 종료돼요"
        description="오류를 Sentry로 보낸 뒤 앱이 꺼져요."
        cancelLabel="취소"
        confirmLabel="오류 발생"
        onCancel={() => setIsConfirmVisible(false)}
        onConfirm={handleConfirmFatal}
      />
    </View>
  );
}
