import { formatParticipantNickname } from '@/features/trip/detail/tripDetailDisplay';
import type { Participant } from '@/features/trip/tripDetailSchema';
import type { SettlementPreview } from '@/features/settlement/settlementSchema';
import type { Currency } from '@/shared/currency';

export const CURRENCY_NAMES: Record<Currency, string> = {
  KRW: '원화',
  JPY: '엔화',
  USD: '달러',
  EUR: '유로',
  CNY: '위안',
};

export function getVisibleParticipantExpenses(
  expenses: SettlementPreview['balances'][number]['expenses'],
  currency?: Currency,
) {
  return expenses.filter(
    (expense) =>
      Number(expense.shareAmount) > 0 &&
      (currency === undefined || expense.currency === currency),
  );
}

// API의 소수점 값을 버리지 않고 원화 접미사로 표시한다.
export function formatSettlementKrw(amount: string) {
  const [integer = '0', decimal = ''] = amount.split('.');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${grouped}${decimal && !/^0+$/.test(decimal) ? `.${decimal}` : ''}원`;
}

// 통화 기호 없이 금액만 표시한다. 소수가 0이면 버린다.
export function formatSettlementAmount(amount: string) {
  return formatSettlementKrw(amount).slice(0, -1);
}

export function formatSettlementParticipantName(
  participant:
    Pick<Participant, 'tripNickname' | 'participantStatus'> | undefined,
  isMe: boolean,
) {
  if (!participant) return '알 수 없는 참여자';
  const nickname = formatParticipantNickname(participant);
  return isMe ? `${nickname} (나)` : nickname;
}

export function getParticipantLabel(
  participant: Participant | undefined,
  currentMemberId: string | null,
) {
  const isMe =
    currentMemberId !== null && participant?.memberId === currentMemberId;
  return formatSettlementParticipantName(participant, isMe);
}
