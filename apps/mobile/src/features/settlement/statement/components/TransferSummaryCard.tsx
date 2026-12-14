import type { ReactNode } from 'react';
import { View } from 'react-native';

import type {
  SettlementStatement,
  SettlementTransfer,
} from '@/features/settlement/settlementSchema';
import { TransferCard } from '@/features/settlement/statement/components/TransferCard';
import {
  formatStatementAmount,
  getStatementParticipantLabel,
} from '@/features/settlement/statement/settlementStatement';
import type { Currency } from '@/shared/currency';
import { SelectionChip } from '@/shared/ui/SelectionChip';
import { Text } from '@/shared/ui/Text';

export type TransferDirection = 'receive' | 'send';

const DIRECTION_STYLES: Record<
  TransferDirection,
  { label: string; chipClassName: string; labelClassName: string }
> = {
  receive: {
    label: '내가 받을 돈',
    chipClassName: 'bg-sky-20',
    labelClassName: 'text-sky-90',
  },
  send: {
    label: '내가 보낼 돈',
    chipClassName: 'bg-red-error-background',
    labelClassName: 'text-red-alert-dark',
  },
};

type TransferSummaryCardProps = {
  direction: TransferDirection;
  currency: Currency;
  totalAmount: string;
  transfers: SettlementTransfer[];
  statement: Pick<SettlementStatement, 'participants' | 'tripMemberId'>;
  renderTransferFooter?: (transfer: SettlementTransfer) => ReactNode;
};

export function TransferSummaryCard({
  direction,
  currency,
  totalAmount,
  transfers,
  statement,
  renderTransferFooter,
}: TransferSummaryCardProps) {
  const style = DIRECTION_STYLES[direction];

  return (
    <View className="rounded-12 gap-14 bg-white p-12">
      <View className="gap-14">
        <View
          className={`rounded-6 h-24 justify-center self-start px-10 ${style.chipClassName}`}
        >
          <Text
            className={`text-caption-2 font-semibold ${style.labelClassName}`}
          >
            {style.label}
          </Text>
        </View>
        <Text className="text-heading-1 text-strong px-4 font-semibold">
          {formatStatementAmount(currency, totalAmount)}
        </Text>
      </View>
      {transfers.length > 0 ? (
        <View className="gap-8">
          {transfers.map((transfer) => (
            <TransferCard
              key={transfer.transferId}
              senderLabel={getStatementParticipantLabel(
                statement,
                transfer.senderTripMemberId,
              )}
              receiverLabel={getStatementParticipantLabel(
                statement,
                transfer.receiverTripMemberId,
              )}
              amountLabel={formatStatementAmount(
                transfer.currency,
                transfer.amount,
              )}
              isReceived={
                direction === 'receive' && transfer.receivedAt !== null
              }
              badge={
                direction === 'send' && transfer.receivedAt !== null ? (
                  <SelectionChip label="보냈어요" tone="badge" />
                ) : null
              }
              footer={renderTransferFooter?.(transfer)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
