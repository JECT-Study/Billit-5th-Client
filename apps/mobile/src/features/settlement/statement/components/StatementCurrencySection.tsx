import type { ReactNode } from 'react';
import { View } from 'react-native';

import type {
  SettlementStatement,
  SettlementTransfer,
} from '@/features/settlement/settlementSchema';
import { SettlementStatementTotalCard } from '@/features/settlement/statement/components/SettlementStatementTotalCard';
import { TransferSummaryCard } from '@/features/settlement/statement/components/TransferSummaryCard';
import { StatementCurrencyHeading } from '@/features/settlement/statement/components/StatementCurrencyHeading';
import type { StatementSection } from '@/features/settlement/statement/settlementStatement';

type StatementCurrencySectionProps = {
  section: StatementSection;
  statement: Pick<SettlementStatement, 'participants' | 'tripMemberId'>;
  hasHeading: boolean;
  renderTransferFooter?: (transfer: SettlementTransfer) => ReactNode;
};

export function StatementCurrencySection({
  section,
  statement,
  hasHeading,
  renderTransferFooter,
}: StatementCurrencySectionProps) {
  return (
    <View className="gap-18">
      <View>
        {hasHeading ? (
          <StatementCurrencyHeading currency={section.currency} />
        ) : null}
        <SettlementStatementTotalCard section={section} />
      </View>
      <TransferSummaryCard
        direction="receive"
        currency={section.currency}
        totalAmount={section.receiveTotal}
        transfers={section.receives}
        statement={statement}
        renderTransferFooter={renderTransferFooter}
      />
      <TransferSummaryCard
        direction="send"
        currency={section.currency}
        totalAmount={section.sendTotal}
        transfers={section.sends}
        statement={statement}
        renderTransferFooter={renderTransferFooter}
      />
    </View>
  );
}
