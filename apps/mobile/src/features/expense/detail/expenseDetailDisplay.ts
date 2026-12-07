import { formatKrwAmount } from '@/features/expense/creation/expenseDisplay';
import { formatMoneyInput } from '@/features/expense/shared/moneyInput';
import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { CURRENCY_SYMBOLS, type Currency } from '@/shared/currency';
import { formatParticipantNickname } from '@/features/trip/detail/tripDetailDisplay';

function trimZeroFraction(amount: string) {
  return amount.endsWith('.00') ? amount.slice(0, -3) : amount;
}

export function formatExpenseKrwAmount(amountKrw: string) {
  return formatKrwAmount(trimZeroFraction(amountKrw));
}

export function formatAppliedExchangeRate(currency: Currency, rate: string) {
  return `${CURRENCY_SYMBOLS[currency]}1 = ${formatMoneyInput(trimZeroFraction(rate))}원`;
}

const UNKNOWN_PARTICIPANT_NAME = '알 수 없는 참여자';

// 나간 회원과 탈퇴 회원도 참여자 목록에 남아 있어 이름을 찾을 수 있다.
export function formatExpenseMemberName(
  participants: Participant[],
  tripMemberId: string,
  currentMemberId: string | null,
) {
  const participant = participants.find(
    (item) => item.tripMemberId === tripMemberId,
  );
  if (!participant) return UNKNOWN_PARTICIPANT_NAME;
  const isMe =
    participant.memberId !== null && participant.memberId === currentMemberId;
  return `${formatParticipantNickname(participant)}${isMe ? ' (나)' : ''}`;
}

const EXCHANGE_RATE_PROVIDER_LABELS: Record<string, string> = {
  ECB: '유럽중앙은행',
};

export function formatExchangeRateProvider(provider: string) {
  return EXCHANGE_RATE_PROVIDER_LABELS[provider] ?? provider;
}

type ExchangeRateBasisInput = Pick<
  ExpenseDetail,
  | 'currency'
  | 'exchangeRateSource'
  | 'exchangeRateProvider'
  | 'exchangeRateBaseDate'
>;

export function formatExchangeRateBasis(detail: ExchangeRateBasisInput) {
  // KRW 지출은 MANUAL로 저장되므로 등록 화면처럼 원화 기준으로 따로 보여준다.
  if (detail.currency === 'KRW') return '원화 기준';
  if (detail.exchangeRateSource === 'MANUAL') return '사용자 등록 기준';
  const provider = detail.exchangeRateProvider
    ? `${formatExchangeRateProvider(detail.exchangeRateProvider)} `
    : '';
  const baseDate = detail.exchangeRateBaseDate
    ? `, ${detail.exchangeRateBaseDate.replaceAll('-', '.')}`
    : '';
  return `${provider}기준환율 (자동${baseDate})`;
}
