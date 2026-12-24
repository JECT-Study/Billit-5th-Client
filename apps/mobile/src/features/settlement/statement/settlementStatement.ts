import {
  decimalString,
  parseDecimal,
} from '@/features/expense/shared/expenseCalculation';
import {
  formatCurrencyAmounts,
  getSettlementLocalDate,
} from '@/features/settlement/settlementDisplay';
import {
  CURRENCY_NAMES,
  formatSettlementParticipantName,
} from '@/features/settlement/settlementPreviewDisplay';
import type {
  SettlementMethod,
  SettlementStatement,
  SettlementTransfer,
} from '@/features/settlement/settlementSchema';
import type { Participant } from '@/features/trip/tripDetailSchema';
import type { Currency } from '@/shared/currency';

export const SETTLEMENT_METHOD_DESCRIPTIONS: Record<SettlementMethod, string> =
  {
    KRW_UNIFIED: '모든 내역을 원화로 정산했어요',
    BY_CURRENCY: '각 통화를 따로 정산했어요',
  };

export const STATEMENT_DELETED_RECORDS_TITLE = '일부 정산 내역이 삭제되었어요';
export const STATEMENT_DELETED_RECORDS_DESCRIPTION =
  '회원탈퇴에 따라 내역 보관 기간이 종료되어\n일부 참여자의 송금 관계와 금액을 더 이상 확인할 수 없어요.';

const ZERO_AMOUNT = '0.00';

function splitBalanceTotals(balance: string | undefined) {
  if (balance === undefined) {
    return { receiveTotal: ZERO_AMOUNT, sendTotal: ZERO_AMOUNT };
  }
  const isSending = balance.startsWith('-');
  const amount = decimalString(
    parseDecimal(isSending ? balance.slice(1) : balance) ?? 0n,
  );
  return isSending
    ? { receiveTotal: ZERO_AMOUNT, sendTotal: amount }
    : { receiveTotal: amount, sendTotal: ZERO_AMOUNT };
}

export function splitTransfers(
  transfers: SettlementTransfer[],
  ownerTripMemberId: string,
) {
  return {
    receives: transfers.filter(
      (transfer) => transfer.receiverTripMemberId === ownerTripMemberId,
    ),
    sends: transfers.filter(
      (transfer) => transfer.senderTripMemberId === ownerTripMemberId,
    ),
  };
}

export function getStatementCurrencies(
  statement: Pick<SettlementStatement, 'settlementMethod' | 'balances'>,
): Currency[] {
  if (statement.settlementMethod === 'KRW_UNIFIED') return ['KRW'];
  return [...new Set(statement.balances.map((balance) => balance.currency))];
}

export type StatementSection = {
  currency: Currency;
  totalAmount: string;
  expenseCount: number;
  paidAmount: string;
  shareAmount: string;
  receives: SettlementTransfer[];
  sends: SettlementTransfer[];
  receiveTotal: string;
  sendTotal: string;
};

export function buildStatementSections(
  statement: SettlementStatement,
): StatementSection[] {
  const isUnified = statement.settlementMethod === 'KRW_UNIFIED';
  const { receives, sends } = splitTransfers(
    statement.transfers,
    statement.tripMemberId,
  );
  return getStatementCurrencies(statement).map((currency) => {
    const ownerBalance = statement.balances.find(
      (balance) =>
        balance.tripMemberId === statement.tripMemberId &&
        balance.currency === currency,
    );
    const currencyReceives = receives.filter(
      (transfer) => transfer.currency === currency,
    );
    const currencySends = sends.filter(
      (transfer) => transfer.currency === currency,
    );
    const currencyTotal = statement.totals.find(
      (total) => total.currency === currency,
    );
    return {
      currency,
      totalAmount: currencyTotal?.amount ?? ZERO_AMOUNT,
      expenseCount: isUnified
        ? statement.expenseCount
        : (currencyTotal?.expenseCount ?? 0),
      paidAmount: ownerBalance?.paidAmount ?? ZERO_AMOUNT,
      shareAmount: ownerBalance?.shareAmount ?? ZERO_AMOUNT,
      receives: currencyReceives,
      sends: currencySends,
      ...splitBalanceTotals(ownerBalance?.balance),
    };
  });
}

export function filterStatementSections(
  sections: StatementSection[],
  currency: Currency | null,
) {
  if (currency === null) return sections;
  return sections.filter((section) => section.currency === currency);
}

export function findMyTripMemberId(
  participants: Participant[],
  currentMemberId: string | null,
) {
  if (currentMemberId === null) return null;
  return (
    participants.find((participant) => participant.memberId === currentMemberId)
      ?.tripMemberId ?? null
  );
}

export function isMyStatement(
  statement: Pick<SettlementStatement, 'tripMemberId'>,
  myTripMemberId: string | null,
) {
  return myTripMemberId !== null && statement.tripMemberId === myTripMemberId;
}

export function getStatementParticipantLabel(
  statement: Pick<SettlementStatement, 'participants' | 'tripMemberId'>,
  tripMemberId: string,
) {
  const participant = statement.participants.find(
    (item) => item.tripMemberId === tripMemberId,
  );
  return formatSettlementParticipantName(
    participant,
    tripMemberId === statement.tripMemberId,
  );
}

export function formatStatementAmount(currency: Currency, amount: string) {
  return formatCurrencyAmounts([{ currency, amount }])[0] ?? '';
}

export function formatStatementCurrencyLabel(currency: Currency) {
  return `${currency} (${CURRENCY_NAMES[currency]})`;
}

export function formatStatementDate(createdAt: string) {
  return `정산일: ${formatStatementPaidDate(getSettlementLocalDate(createdAt))}`;
}

export function formatStatementPaidDate(paidDate: string) {
  return paidDate.split('-').join('.');
}
