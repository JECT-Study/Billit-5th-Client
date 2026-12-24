import { View } from 'react-native';

import {
  STATEMENT_DELETED_RECORDS_DESCRIPTION,
  STATEMENT_DELETED_RECORDS_TITLE,
} from '@/features/settlement/statement/settlementStatement';
import { InfoWarningIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

export function StatementDeletedNotice() {
  return (
    <View
      accessibilityRole="alert"
      className="rounded-12 gap-6 bg-white px-8 py-12"
    >
      <View className="flex-row items-center gap-6">
        <InfoWarningIcon color={COLORS['red-alert-dark']} />
        <Text className="text-label-1 text-red-alert-dark font-medium">
          {STATEMENT_DELETED_RECORDS_TITLE}
        </Text>
      </View>
      <Text className="text-caption-1 text-gray-7 px-4 font-medium">
        {STATEMENT_DELETED_RECORDS_DESCRIPTION}
      </Text>
    </View>
  );
}
