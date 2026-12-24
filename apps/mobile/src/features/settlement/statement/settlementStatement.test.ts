import type {
  SettlementStatement,
  SettlementTransfer,
} from '@/features/settlement/settlementSchema';
import {
  buildStatementSections,
  filterStatementSections,
  findMyTripMemberId,
  formatStatementAmount,
  formatStatementDate,
  formatStatementPaidDate,
  getStatementCurrencies,
  getStatementParticipantLabel,
  isMyStatement,
  splitTransfers,
} from '@/features/settlement/statement/settlementStatement';
import type { Participant } from '@/features/trip/tripDetailSchema';

function transfer(
  transferId: string,
  sender: string,
  receiver: string,
  amount: string,
  currency: SettlementTransfer['currency'] = 'KRW',
): SettlementTransfer {
  return {
    transferId,
    senderTripMemberId: sender,
    receiverTripMemberId: receiver,
    currency,
    amount,
    receivedAt: null,
    isReceivable: true,
  };
}

function expense(
  expenseId: string,
  currency: SettlementStatement['expenses'][number]['currency'],
): SettlementStatement['expenses'][number] {
  return {
    expenseId,
    name: '지출',
    paidDate: '2026-10-20',
    paymentMethod: 'CARD',
    currency,
    exchangeRate: '1.00',
    amount: '10.00',
    shareAmount: '5.00',
    amountKrw: '10.00',
    shareAmountKrw: '5.00',
    payerTripMemberId: 'm-1',
  };
}

function statement(
  overrides: Partial<SettlementStatement> = {},
): SettlementStatement {
  return {
    settlementId: 's-1',
    tripId: 'trip-1',
    status: 'IN_PROGRESS',
    settlementMethod: 'KRW_UNIFIED',
    expenseCount: 3,
    createdAt: '2026-10-27T03:00:00Z',
    totals: [{ currency: 'KRW', amount: '30000.00', expenseCount: 3 }],
    tripName: '도쿄 여행',
    hasDeletedRecords: false,
    tripMemberId: 'm-1',
    participants: [
      {
        tripMemberId: 'm-1',
        tripNickname: '김예은',
        participantStatus: 'MEMBER',
      },
      {
        tripMemberId: 'm-2',
        tripNickname: '박민호',
        participantStatus: 'MEMBER',
      },
      {
        tripMemberId: 'm-3',
        tripNickname: '나간 회원 1',
        participantStatus: 'LEFT',
      },
      {
        tripMemberId: 'm-4',
        tripNickname: '탈퇴한 사용자 1',
        participantStatus: 'WITHDRAWN',
      },
    ],
    balances: [
      {
        tripMemberId: 'm-1',
        currency: 'KRW',
        paidAmount: '20000.00',
        shareAmount: '10000.00',
        balance: '10000.00',
      },
    ],
    transfers: [
      transfer('t-1', 'm-2', 'm-1', '5000.10'),
      transfer('t-2', 'm-3', 'm-1', '4999.90'),
    ],
    expenses: [],
    ...overrides,
  };
}

describe('splitTransfers', () => {
  it('정산서 주인이 받는 송금과 보내는 송금으로 나눈다', () => {
    const { receives, sends } = splitTransfers(
      [...statement().transfers, transfer('t-3', 'm-1', 'm-4', '100.00')],
      'm-1',
    );
    expect(receives.map((item) => item.transferId)).toEqual(['t-1', 't-2']);
    expect(sends.map((item) => item.transferId)).toEqual(['t-3']);
  });

  it('주인과 관련 없는 송금은 어느 쪽에도 넣지 않는다', () => {
    const { receives, sends } = splitTransfers(
      [transfer('t-9', 'm-2', 'm-3', '1.00')],
      'm-1',
    );
    expect(receives).toEqual([]);
    expect(sends).toEqual([]);
  });
});

describe('buildStatementSections', () => {
  it('원화 통합 정산은 섹션 하나에 주인 기준 금액을 담는다', () => {
    expect(buildStatementSections(statement())).toEqual([
      expect.objectContaining({
        currency: 'KRW',
        totalAmount: '30000.00',
        expenseCount: 3,
        paidAmount: '20000.00',
        shareAmount: '10000.00',
        receiveTotal: '10000.00',
        sendTotal: '0.00',
      }),
    ]);
  });

  it('송금이 삭제돼도 보낼 돈은 정산서 주인의 음수 balance에서 -를 뗀 값이다', () => {
    const [section] = buildStatementSections(
      statement({
        balances: [
          {
            tripMemberId: 'm-1',
            currency: 'KRW',
            paidAmount: '0.00',
            shareAmount: '12000.00',
            balance: '-12000.00',
          },
        ],
        transfers: [],
      }),
    );
    expect(section).toEqual(
      expect.objectContaining({
        sends: [],
        receiveTotal: '0.00',
        sendTotal: '12000.00',
      }),
    );
  });

  it('송금이 삭제돼도 받을 돈은 정산서 주인의 양수 balance다', () => {
    const [section] = buildStatementSections(
      statement({
        balances: [
          {
            tripMemberId: 'm-1',
            currency: 'KRW',
            paidAmount: '24000.00',
            shareAmount: '12000.00',
            balance: '12000.00',
          },
        ],
        transfers: [],
      }),
    );
    expect(section).toEqual(
      expect.objectContaining({
        receives: [],
        receiveTotal: '12000.00',
        sendTotal: '0.00',
      }),
    );
  });

  it('balance가 0이거나 주인의 balance가 없으면 받을 돈과 보낼 돈이 모두 0이다', () => {
    const zeroBalance = {
      tripMemberId: 'm-1',
      currency: 'KRW' as const,
      paidAmount: '10000.00',
      shareAmount: '10000.00',
      balance: '0.00',
    };
    for (const balances of [[zeroBalance], []]) {
      expect(
        buildStatementSections(statement({ balances, transfers: [] }))[0],
      ).toEqual(
        expect.objectContaining({ receiveTotal: '0.00', sendTotal: '0.00' }),
      );
    }
  });

  it('다른 참여자의 정산서면 그 참여자의 balance로 계산한다', () => {
    const [section] = buildStatementSections(
      statement({
        tripMemberId: 'm-2',
        balances: [
          {
            tripMemberId: 'm-1',
            currency: 'KRW',
            paidAmount: '20000.00',
            shareAmount: '10000.00',
            balance: '10000.00',
          },
          {
            tripMemberId: 'm-2',
            currency: 'KRW',
            paidAmount: '0.00',
            shareAmount: '10000.00',
            balance: '-10000.00',
          },
        ],
        transfers: [],
      }),
    );
    expect(section).toEqual(
      expect.objectContaining({
        paidAmount: '0.00',
        receiveTotal: '0.00',
        sendTotal: '10000.00',
      }),
    );
  });

  it('통화별 정산은 balances의 통화마다 섹션을 만들고 송금이 없으면 합계 0이다', () => {
    const sections = buildStatementSections(
      statement({
        settlementMethod: 'BY_CURRENCY',
        totals: [
          { currency: 'USD', amount: '88.00', expenseCount: 2 },
          { currency: 'JPY', amount: '1000.00', expenseCount: 1 },
        ],
        balances: [
          {
            tripMemberId: 'm-2',
            currency: 'USD',
            paidAmount: '0.00',
            shareAmount: '44.00',
            balance: '-44.00',
          },
          {
            tripMemberId: 'm-1',
            currency: 'USD',
            paidAmount: '88.00',
            shareAmount: '44.00',
            balance: '44.00',
          },
          {
            tripMemberId: 'm-1',
            currency: 'JPY',
            paidAmount: '0.00',
            shareAmount: '500.00',
            balance: '-500.00',
          },
        ],
        transfers: [
          transfer('t-1', 'm-2', 'm-1', '44.00', 'USD'),
          transfer('t-2', 'm-1', 'm-2', '500.00', 'JPY'),
        ],
        expenses: [
          expense('e-1', 'USD'),
          expense('e-2', 'USD'),
          expense('e-3', 'JPY'),
        ],
      }),
    );
    expect(sections.map((section) => section.currency)).toEqual(['USD', 'JPY']);
    expect(sections[0]).toEqual(
      expect.objectContaining({
        totalAmount: '88.00',
        expenseCount: 2,
        paidAmount: '88.00',
        receiveTotal: '44.00',
        sendTotal: '0.00',
      }),
    );
    expect(sections[1]).toEqual(
      expect.objectContaining({
        totalAmount: '1000.00',
        expenseCount: 1,
        paidAmount: '0.00',
        shareAmount: '500.00',
        receiveTotal: '0.00',
        sendTotal: '500.00',
      }),
    );
  });

  it('통화별 정산은 지출이 삭제돼도 totals의 지출 건수를 쓴다', () => {
    const sections = buildStatementSections(
      statement({
        settlementMethod: 'BY_CURRENCY',
        totals: [
          { currency: 'USD', amount: '88.00', expenseCount: 2 },
          { currency: 'JPY', amount: '1000.00', expenseCount: 1 },
        ],
        balances: [
          {
            tripMemberId: 'm-1',
            currency: 'USD',
            paidAmount: '0.00',
            shareAmount: '44.00',
            balance: '-44.00',
          },
          {
            tripMemberId: 'm-1',
            currency: 'JPY',
            paidAmount: '0.00',
            shareAmount: '500.00',
            balance: '-500.00',
          },
          {
            tripMemberId: 'm-1',
            currency: 'EUR',
            paidAmount: '0.00',
            shareAmount: '0.00',
            balance: '0.00',
          },
        ],
        expenses: [],
      }),
    );
    expect(
      sections.map(({ currency, expenseCount }) => ({
        currency,
        expenseCount,
      })),
    ).toEqual([
      { currency: 'USD', expenseCount: 2 },
      { currency: 'JPY', expenseCount: 1 },
      { currency: 'EUR', expenseCount: 0 },
    ]);
  });

  it('선택한 통화 섹션만 남기고, 선택이 없으면 모두 보여준다', () => {
    const sections = buildStatementSections(
      statement({
        settlementMethod: 'BY_CURRENCY',
        balances: [
          {
            tripMemberId: 'm-1',
            currency: 'USD',
            paidAmount: '0.00',
            shareAmount: '0.00',
            balance: '0.00',
          },
          {
            tripMemberId: 'm-1',
            currency: 'JPY',
            paidAmount: '0.00',
            shareAmount: '0.00',
            balance: '0.00',
          },
        ],
      }),
    );
    expect(filterStatementSections(sections, null)).toHaveLength(2);
    expect(
      filterStatementSections(sections, 'JPY').map(
        (section) => section.currency,
      ),
    ).toEqual(['JPY']);
  });
});

describe('getStatementCurrencies', () => {
  it('원화 통합이면 KRW만, 통화별이면 balances 통화를 중복 없이 순서대로 돌려준다', () => {
    expect(getStatementCurrencies(statement())).toEqual(['KRW']);
    expect(
      getStatementCurrencies(
        statement({
          settlementMethod: 'BY_CURRENCY',
          balances: ['USD', 'JPY', 'USD', 'KRW'].map((currency, index) => ({
            tripMemberId: `m-${index}`,
            currency: currency as 'USD',
            paidAmount: '0.00',
            shareAmount: '0.00',
            balance: '0.00',
          })),
        }),
      ),
    ).toEqual(['USD', 'JPY', 'KRW']);
  });
});

describe('getStatementParticipantLabel', () => {
  it('정산서 주인에게만 (나)를 붙이고 탈퇴·알 수 없는 참여자를 구분한다', () => {
    const value = statement();
    expect(getStatementParticipantLabel(value, 'm-1')).toBe('김예은 (나)');
    expect(getStatementParticipantLabel(value, 'm-2')).toBe('박민호');
    expect(getStatementParticipantLabel(value, 'm-3')).toBe('나간 회원 1');
    expect(getStatementParticipantLabel(value, 'm-4')).toBe('탈퇴한 사용자 1');
    expect(getStatementParticipantLabel(value, 'm-9')).toBe(
      '알 수 없는 참여자',
    );
  });

  it('다른 참여자의 정산서면 그 주인에게 (나)를 붙인다', () => {
    expect(
      getStatementParticipantLabel(statement({ tripMemberId: 'm-2' }), 'm-2'),
    ).toBe('박민호 (나)');
  });
});

function participant(index: number, memberId: string | null): Participant {
  return {
    tripMemberId: `m-${index}`,
    memberId,
    tripNickname: `닉네임${index}`,
    role: 'MEMBER',
    participantStatus: 'MEMBER',
    shareAmountKrw: '0.00',
  };
}

describe('findMyTripMemberId / isMyStatement', () => {
  const participants = [participant(1, 'member-1'), participant(2, null)];

  it('memberId로 내 tripMemberId를 찾는다', () => {
    expect(findMyTripMemberId(participants, 'member-1')).toBe('m-1');
    expect(findMyTripMemberId(participants, 'member-9')).toBeNull();
    expect(findMyTripMemberId(participants, null)).toBeNull();
  });

  it('정산서 주인이 나일 때만 내 정산서다', () => {
    expect(isMyStatement({ tripMemberId: 'm-1' }, 'm-1')).toBe(true);
    expect(isMyStatement({ tripMemberId: 'm-2' }, 'm-1')).toBe(false);
    expect(isMyStatement({ tripMemberId: 'm-1' }, null)).toBe(false);
  });
});

describe('표시 함수', () => {
  it('원화와 외화 금액을 표시한다', () => {
    expect(formatStatementAmount('KRW', '6789000.00')).toBe('6,789,000원');
    expect(formatStatementAmount('USD', '0.00')).toBe('$0');
  });

  it('결제일을 점으로 구분해 표시한다', () => {
    expect(formatStatementPaidDate('2026-10-20')).toBe('2026.10.20');
  });

  it('정산일을 기기 시간대 날짜로 표시한다', () => {
    expect(formatStatementDate('2026-10-26T16:00:00Z')).toBe(
      '정산일: 2026.10.27',
    );
  });
});
