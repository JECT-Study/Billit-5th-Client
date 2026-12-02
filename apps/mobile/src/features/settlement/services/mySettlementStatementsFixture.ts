import type { SettlementStatement } from '@/features/settlement/settlementStatementSchema';

const base = {
  expenseCount: 3,
  createdAt: '2026-11-05T03:00:00Z',
  tripMemberId: 'trip-member-1',
} as const;

export const KRW_UNIFIED_STATEMENT: SettlementStatement = {
  ...base,
  settlementId: 'settlement-krw-unified',
  tripId: 'trip-jeju',
  status: 'IN_PROGRESS',
  settlementMethod: 'KRW_UNIFIED',
  totals: [{ currency: 'KRW', amount: '128000.00' }],
  tripName: '제주도 주말 여행',
  startDate: '2026-11-20',
  endDate: '2026-11-22',
};

export const SINGLE_FOREIGN_STATEMENT: SettlementStatement = {
  ...base,
  settlementId: 'settlement-single-foreign',
  tripId: 'trip-sf',
  status: 'IN_PROGRESS',
  settlementMethod: 'BY_CURRENCY',
  totals: [
    { currency: 'USD', amount: '4.00' },
    { currency: 'KRW', amount: '6000.00' },
  ],
  tripName: '샌프란시스코 여행',
  startDate: '2026-10-18',
  endDate: '2026-10-20',
};

export const MULTI_FOREIGN_STATEMENT: SettlementStatement = {
  ...base,
  settlementId: 'settlement-multi-foreign',
  tripId: 'trip-europe',
  status: 'COMPLETED',
  settlementMethod: 'BY_CURRENCY',
  totals: [
    { currency: 'EUR', amount: '250.50' },
    { currency: 'JPY', amount: '12000.00' },
    { currency: 'KRW', amount: '35000.00' },
  ],
  tripName: '유럽 일주',
  startDate: '2026-09-01',
  endDate: '2026-09-14',
};

export const CANCELED_STATEMENT: SettlementStatement = {
  ...base,
  settlementId: 'settlement-canceled',
  tripId: 'trip-osaka',
  status: 'CANCELED',
  settlementMethod: 'BY_CURRENCY',
  totals: [{ currency: 'JPY', amount: '8000.00' }],
  tripName: '오사카 먹방 여행',
  startDate: '2026-08-10',
  endDate: '2026-08-12',
};

export const NO_TRIP_INFO_STATEMENT: SettlementStatement = {
  ...base,
  settlementId: 'settlement-no-trip-info',
  tripId: 'trip-unknown',
  status: 'COMPLETED',
  settlementMethod: 'KRW_UNIFIED',
  totals: [{ currency: 'KRW', amount: '42000.00' }],
};

export const NO_AMOUNT_STATEMENT: SettlementStatement = {
  ...base,
  settlementId: 'settlement-no-amount',
  tripId: 'trip-busan',
  status: 'COMPLETED',
  settlementMethod: 'KRW_UNIFIED',
  totals: [],
  tripName: '부산 여행',
  startDate: '2026-07-01',
  endDate: '2026-07-02',
};

export const MY_SETTLEMENT_STATEMENTS_FIXTURE: readonly SettlementStatement[] =
  [
    KRW_UNIFIED_STATEMENT,
    SINGLE_FOREIGN_STATEMENT,
    MULTI_FOREIGN_STATEMENT,
    CANCELED_STATEMENT,
  ];

export const EMPTY_SETTLEMENT_STATEMENTS_FIXTURE: readonly SettlementStatement[] =
  [];
