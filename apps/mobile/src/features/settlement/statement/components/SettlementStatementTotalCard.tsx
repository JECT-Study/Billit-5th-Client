import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  formatStatementAmount,
  type StatementSection,
} from '@/features/settlement/statement/settlementStatement';
import { CaretDownLgIcon, CaretUpLgIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';

type SettlementStatementTotalCardProps = {
  section: Pick<
    StatementSection,
    'currency' | 'totalAmount' | 'expenseCount' | 'paidAmount' | 'shareAmount'
  >;
};

function AmountRow({
  label,
  description,
  amount,
}: {
  label: string;
  description: string;
  amount: string;
}) {
  return (
    <View className="flex-row items-center justify-between gap-8">
      <View className="shrink gap-4">
        <Text className="text-label-1 text-primary font-semibold">{label}</Text>
        <Text className="text-caption-2 text-muted font-semibold">
          {description}
        </Text>
      </View>
      <Text className="text-headline-1 text-strong font-semibold">
        {`총 ${amount}`}
      </Text>
    </View>
  );
}

export function SettlementStatementTotalCard({
  section,
}: SettlementStatementTotalCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const CaretIcon = isExpanded ? CaretUpLgIcon : CaretDownLgIcon;

  function handleToggle() {
    setIsExpanded((value) => !value);
  }

  return (
    <View className="rounded-12 py-18 gap-14 bg-white px-12">
      <View className="flex-row items-center justify-between">
        <View className="rounded-6 bg-gray-1 h-24 justify-center px-10">
          <Text className="text-caption-2 text-secondary font-semibold">
            정산 총액
          </Text>
        </View>
        <Text className="text-caption-2 text-secondary font-semibold">
          {`지출 ${section.expenseCount}건`}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="나의 결제와 부담 보기"
        accessibilityState={{ expanded: isExpanded }}
        onPress={handleToggle}
        className="flex-row items-center gap-10 px-4"
      >
        <Text className="text-heading-1 text-strong flex-1 font-semibold">
          {`총 ${formatStatementAmount(section.currency, section.totalAmount)}`}
        </Text>
        <CaretIcon />
      </Pressable>
      {isExpanded ? (
        <View className="border-gray-3 gap-14 border-t pt-14">
          <View className="rounded-6 bg-gray-1 h-24 justify-center self-start px-10">
            <Text className="text-caption-2 text-secondary font-semibold">
              나의 결제와 부담
            </Text>
          </View>
          <AmountRow
            label="나의 총 결제액"
            description="내가 결제자인 금액"
            amount={formatStatementAmount(section.currency, section.paidAmount)}
          />
          <AmountRow
            label="나의 총 부담액"
            description="내가 실제로 부담하는 금액"
            amount={formatStatementAmount(
              section.currency,
              section.shareAmount,
            )}
          />
        </View>
      ) : null}
    </View>
  );
}
