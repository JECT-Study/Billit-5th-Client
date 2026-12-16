import { getNotificationDestination } from './notificationDestination';

const settlement = { tripId: '10', settlementId: '77', expenseId: null };
const expense = { tripId: '10', settlementId: null, expenseId: '20' };

const MY_STATEMENT = {
  kind: 'screen',
  href: {
    pathname: '/my/settlement-statements/[settlementId]',
    params: { settlementId: '77' },
  },
};

describe('참여 중인 여행', () => {
  it.each(['SETTLEMENT_REQUESTED', 'TRANSFER_RECEIVED'] as const)(
    '%s은 내 정산서를 연다',
    (type) => {
      expect(
        getNotificationDestination({
          ...settlement,
          type,
          isTripAvailable: true,
        }),
      ).toEqual(MY_STATEMENT);
    },
  );

  it('SETTLEMENT_CANCELED는 여행방을 정산 탭과 취소 필터로 연다', () => {
    expect(
      getNotificationDestination({
        ...settlement,
        type: 'SETTLEMENT_CANCELED',
        isTripAvailable: true,
      }),
    ).toEqual({
      kind: 'screen',
      href: {
        pathname: '/trips/[tripId]',
        params: {
          tripId: '10',
          recordTab: 'SETTLEMENT',
          settlementStatus: 'CANCELED',
        },
      },
    });
  });

  it('EXPENSE_CREATED는 지출 상세를 연다', () => {
    expect(
      getNotificationDestination({
        ...expense,
        type: 'EXPENSE_CREATED',
        isTripAvailable: true,
      }),
    ).toEqual({
      kind: 'screen',
      href: {
        pathname: '/trips/[tripId]/expenses/[expenseId]',
        params: { tripId: '10', expenseId: '20' },
      },
    });
  });
});

describe('나갔거나 삭제된 여행', () => {
  it.each([
    'SETTLEMENT_REQUESTED',
    'SETTLEMENT_CANCELED',
    'TRANSFER_RECEIVED',
  ] as const)('%s은 내 정산서를 연다', (type) => {
    expect(
      getNotificationDestination({
        ...settlement,
        type,
        isTripAvailable: false,
      }),
    ).toEqual(MY_STATEMENT);
  });

  it('EXPENSE_CREATED는 이동하지 않고 토스트를 띄운다', () => {
    expect(
      getNotificationDestination({
        ...expense,
        type: 'EXPENSE_CREATED',
        isTripAvailable: false,
      }),
    ).toEqual({
      kind: 'toast',
      message: '더 이상 참여하지 않는 여행방이에요.',
    });
  });
});
