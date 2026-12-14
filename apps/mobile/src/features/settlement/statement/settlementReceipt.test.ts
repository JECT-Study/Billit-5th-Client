import { AxiosError } from 'axios';

import type {
  SettlementStatement,
  SettlementTransfer,
} from '@/features/settlement/settlementSchema';
import {
  applyReceiptConfirmation,
  canReceiveTransfer,
  getReceiveCheckState,
  getReceiveTransferErrorMessage,
  isReceiptConflictError,
} from '@/features/settlement/statement/settlementReceipt';

function transfer(
  overrides: Partial<SettlementTransfer> = {},
): SettlementTransfer {
  return {
    transferId: 't-1',
    senderTripMemberId: 'm-2',
    receiverTripMemberId: 'm-1',
    currency: 'KRW',
    amount: '1000.00',
    receivedAt: null,
    isReceivable: true,
    ...overrides,
  };
}

const myStatement = { tripMemberId: 'm-1', status: 'IN_PROGRESS' } as const;

describe('canReceiveTransfer', () => {
  it('내 정산서에서 내가 받을 미확인 송금이고 정산중이면 받을 수 있다', () => {
    expect(
      canReceiveTransfer({
        transfer: transfer(),
        statement: myStatement,
        myTripMemberId: 'm-1',
      }),
    ).toBe(true);
  });

  it.each([
    [
      '다른 참여자의 정산서',
      { statement: { ...myStatement, tripMemberId: 'm-2' } },
    ],
    [
      '내가 보내는 송금',
      {
        transfer: transfer({
          senderTripMemberId: 'm-1',
          receiverTripMemberId: 'm-2',
        }),
      },
    ],
    ['받을 수 없는 송금', { transfer: transfer({ isReceivable: false }) }],
    [
      '이미 받은 송금',
      { transfer: transfer({ receivedAt: '2026-10-28T00:00:00Z' }) },
    ],
    [
      '정산완료',
      { statement: { ...myStatement, status: 'COMPLETED' as const } },
    ],
    [
      '정산 취소',
      { statement: { ...myStatement, status: 'CANCELED' as const } },
    ],
    ['내 tripMemberId를 모름', { myTripMemberId: null }],
  ])('%s이면 받을 수 없다', (_, overrides) => {
    expect(
      canReceiveTransfer({
        transfer: transfer(),
        statement: myStatement,
        myTripMemberId: 'm-1',
        ...overrides,
      }),
    ).toBe(false);
  });
});

describe('getReceiveCheckState', () => {
  it('받은 송금은 정산 상태와 관계없이 체크 상태다', () => {
    expect(
      getReceiveCheckState({
        transfer: transfer({
          receivedAt: '2026-10-28T00:00:00Z',
          isReceivable: false,
        }),
        statement: { ...myStatement, status: 'COMPLETED' },
        myTripMemberId: 'm-1',
      }),
    ).toBe('received');
  });

  it('받을 수 있으면 receivable, 아니면 disabled다', () => {
    expect(
      getReceiveCheckState({
        transfer: transfer(),
        statement: myStatement,
        myTripMemberId: 'm-1',
      }),
    ).toBe('receivable');
    expect(
      getReceiveCheckState({
        transfer: transfer({ isReceivable: false }),
        statement: { ...myStatement, status: 'CANCELED' },
        myTripMemberId: 'm-1',
      }),
    ).toBe('disabled');
  });
});

describe('보낸 사람의 받았어요 표시', () => {
  const sentTransfer = transfer({
    senderTripMemberId: 'm-1',
    receiverTripMemberId: 'm-2',
  });

  it('상대가 받기 전이면 누를 수 없는 waiting이다', () => {
    const input = {
      transfer: sentTransfer,
      statement: myStatement,
      myTripMemberId: 'm-1',
    };
    expect(canReceiveTransfer(input)).toBe(false);
    expect(getReceiveCheckState(input)).toBe('waiting');
  });

  it('상대가 받았으면 received다', () => {
    expect(
      getReceiveCheckState({
        transfer: { ...sentTransfer, receivedAt: '2026-10-28T00:00:00Z' },
        statement: myStatement,
        myTripMemberId: 'm-1',
      }),
    ).toBe('received');
  });

  it('정산중이 아니면 disabled다', () => {
    expect(
      getReceiveCheckState({
        transfer: sentTransfer,
        statement: { ...myStatement, status: 'CANCELED' },
        myTripMemberId: 'm-1',
      }),
    ).toBe('disabled');
  });
});

describe('applyReceiptConfirmation', () => {
  const statement = {
    settlementId: 's-1',
    status: 'IN_PROGRESS',
    transfers: [transfer(), transfer({ transferId: 't-2' })],
  } as SettlementStatement;

  it('해당 송금의 receivedAt과 정산 상태를 응답값으로 바꾼다', () => {
    const next = applyReceiptConfirmation(statement, {
      transferId: 't-1',
      receivedAt: '2026-10-28T00:00:00Z',
      settlementId: 's-1',
      status: 'COMPLETED',
    });
    expect(next.status).toBe('COMPLETED');
    expect(next.transfers[0]).toEqual(
      expect.objectContaining({
        receivedAt: '2026-10-28T00:00:00Z',
        isReceivable: false,
      }),
    );
    expect(next.transfers[1]).toBe(statement.transfers[1]);
  });

  it('다른 정산의 응답이면 그대로 둔다', () => {
    expect(
      applyReceiptConfirmation(statement, {
        transferId: 't-1',
        receivedAt: '2026-10-28T00:00:00Z',
        settlementId: 's-9',
        status: 'COMPLETED',
      }),
    ).toBe(statement);
  });
});

function apiError(status: number, message?: string) {
  return new AxiosError('error', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: {} as never,
    data: { code: 'SETTLEMENT_RECEIPT_NOT_ALLOWED', message },
  });
}

describe('받았어요 오류', () => {
  it('409는 이미 처리된 송금으로 본다', () => {
    expect(isReceiptConflictError(apiError(409))).toBe(true);
    expect(isReceiptConflictError(apiError(403))).toBe(false);
    expect(isReceiptConflictError(new Error('network'))).toBe(false);
  });

  it('서버 문구를, 없으면 기본 문구를 보여준다', () => {
    expect(getReceiveTransferErrorMessage(apiError(409, '처리됨'))).toBe(
      '처리됨',
    );
    expect(getReceiveTransferErrorMessage(new Error('network'))).toBe(
      '받았어요로 표시하지 못했어요. 다시 시도해주세요.',
    );
  });
});
