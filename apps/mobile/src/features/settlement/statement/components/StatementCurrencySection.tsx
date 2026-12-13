import type { ReactNode } from 'react';
import { View } from 'react-native';

import type {
  SettlementStatement,
  SettlementTransfer,
} from '@/features/settlement/settlementSchema';
import { SettlementStatementTotalCard } from '@/features/settlement/statement/components/SettlementStatementTotalCard';
import { TransferSummaryCard } from '@/features/settlement/statement/components/TransferSummaryCard';
import {
  formatStatementCurrencyLabel,
  type StatementSection,
} from '@/features/settlement/statement/settlementStatement';
import { CurrencyFlag } from '@/shared/ui/CurrencyFlag';
import { Text } from '@/shared/ui/Text';

type StatementCurrencySectionProps = {
  section: StatementSection;
  statement: Pick<SettlementStatement, 'participants' | 'tripMemberId'>;
  hasHeading: boolean;
  renderReceiveFooter?: (transfer: SettlementTransfer) => ReactNode;
};

export function StatementCurrencySection({
  section,
  statement,
  hasHeading,
  renderReceiveFooter,
}: StatementCurrencySectionProps) {
  return (
    <View className="gap-18">
      <View>
        {hasHeading ? (
          <View className="flex-row items-center gap-6 px-4 py-8">
            <View className="h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-white">
              <CurrencyFlag currency={section.currency} />
            </View>
            <Text className="text-body-1 text-strong font-semibold">
              {`${formatStatementCurrencyLabel(section.currency)} 정산`}
            </Text>
          </View>
        ) : null}
        <SettlementStatementTotalCard section={section} />
      </View>
      <TransferSummaryCard
        direction="receive"
        currency={section.currency}
        totalAmount={section.receiveTotal}
        transfers={section.receives}
        statement={statement}
        renderTransferFooter={renderReceiveFooter}
      />
      <TransferSummaryCard
        direction="send"
        currency={section.currency}
        totalAmount={section.sendTotal}
        transfers={section.sends}
        statement={statement}
      />
    </View>
  );
}
