import { View } from 'react-native';

import { parseApiError } from '@/lib/apiError';
import { Button } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';

const NOT_FOUND_MESSAGE = '정산서를 찾을 수 없어요.';
const LOAD_FAILED_MESSAGE = '정산서를 불러오지 못했어요.';

type StatementErrorViewProps = {
  error: unknown;
  onRetry: () => void;
};

export function StatementErrorView({
  error,
  onRetry,
}: StatementErrorViewProps) {
  const isNotFound = parseApiError(error)?.status === 404;

  function handleRetry() {
    onRetry();
  }

  return (
    <View className="flex-1 items-center justify-center gap-12 py-40">
      <Text className="text-label-1 text-primary text-center font-medium">
        {isNotFound ? NOT_FOUND_MESSAGE : LOAD_FAILED_MESSAGE}
      </Text>
      {isNotFound ? null : (
        <Button
          label="다시 시도"
          variant="inline"
          onPress={handleRetry}
          className="self-center"
        />
      )}
    </View>
  );
}
