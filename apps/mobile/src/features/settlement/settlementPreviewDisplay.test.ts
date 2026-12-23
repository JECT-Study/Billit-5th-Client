import {
  formatSettlementAmount,
  formatSettlementKrw,
  getParticipantLabel,
  getVisibleParticipantExpenses,
} from './settlementPreviewDisplay';
import type { Participant } from '@/features/trip/tripDetailSchema';
import type { SettlementPreview } from '@/features/settlement/settlementSchema';

it('결제 통화 부담액이 0인 지출은 숨기고 통화 필터를 적용한다', () => {
  const expenses: SettlementPreview['balances'][number]['expenses'] = [
    {
      expenseId: '1',
      name: '식사',
      paidDate: '2026-12-10',
      currency: 'KRW',
      shareAmount: '0.00',
      shareAmountKrw: '0.00',
      payerTripMemberId: '1',
    },
    {
      expenseId: '2',
      name: '택시',
      paidDate: '2026-12-10',
      currency: 'KRW',
      shareAmount: '100.00',
      shareAmountKrw: '100.00',
      payerTripMemberId: '1',
    },
    {
      expenseId: '3',
      name: '음료',
      paidDate: '2026-12-10',
      currency: 'USD',
      shareAmount: '0.01',
      shareAmountKrw: '0.00',
      payerTripMemberId: '2',
    },
  ];
  expect(
    getVisibleParticipantExpenses(expenses).map((item) => item.expenseId),
  ).toEqual(['2', '3']);
  expect(
    getVisibleParticipantExpenses(expenses, 'USD').map(
      (item) => item.expenseId,
    ),
  ).toEqual(['3']);
  expect(getVisibleParticipantExpenses(expenses, 'JPY')).toEqual([]);
});

it('원화 금액의 소수값을 버리지 않고 표시한다', () => {
  expect(formatSettlementKrw('6789000.00')).toBe('6,789,000원');
  expect(formatSettlementKrw('1234.50')).toBe('1,234.50원');
});

it('통화 기호 없이 금액만 표시한다', () => {
  expect(formatSettlementAmount('6789000.00')).toBe('6,789,000');
  expect(formatSettlementAmount('20.50')).toBe('20.50');
});

describe('getParticipantLabel', () => {
  const participant: Participant = {
    tripMemberId: '1',
    memberId: '10',
    tripNickname: '김예은',
    role: 'MEMBER',
    participantStatus: 'MEMBER',
    shareAmountKrw: '0.00',
  };

  it('로그인한 회원이면 (나)를 붙인다', () => {
    expect(getParticipantLabel(participant, '10')).toBe('김예은 (나)');
    expect(getParticipantLabel(participant, '11')).toBe('김예은');
    expect(getParticipantLabel(participant, null)).toBe('김예은');
  });

  it('탈퇴·나간 참여자는 서버 닉네임을 그대로 쓰고 없는 참여자는 대체 문구를 쓴다', () => {
    expect(
      getParticipantLabel(
        {
          ...participant,
          tripNickname: '탈퇴한 사용자 1',
          participantStatus: 'WITHDRAWN',
        },
        '11',
      ),
    ).toBe('탈퇴한 사용자 1');
    expect(
      getParticipantLabel(
        {
          ...participant,
          tripNickname: '나간 회원 1',
          participantStatus: 'LEFT',
        },
        '11',
      ),
    ).toBe('나간 회원 1');
    expect(getParticipantLabel(undefined, '10')).toBe('알 수 없는 참여자');
  });
});
