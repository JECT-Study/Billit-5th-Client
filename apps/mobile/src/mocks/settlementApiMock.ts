import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';

import type {
  CurrencyAmount,
  SettlementDetail,
  SettlementStatement,
  SettlementStatus,
  SettlementSummary,
  SettlementTransfer,
  StatementSummary,
} from '@/features/settlement/settlementSchema';
import {
  decimalString,
  parseDecimal,
} from '@/features/expense/shared/expenseCalculation';
import { getSettlementLocalDate } from '@/features/settlement/settlementDisplay';
import { apiClient } from '@/lib/api';
import { findMockTrip, findMockTripParticipants } from '@/mocks/tripApiMock';
import { toApiError, toResponse } from '@/mocks/mockHttp';

type MockSettlement = Omit<SettlementDetail, 'transfers'> & {
  transfers: SettlementTransfer[];
  deletedTransfers?: SettlementTransfer[];
  hasDeletedExpenses?: boolean;
  mySendTotals: CurrencyAmount[] | null;
};

// 여행 목(tripApiMock)의 참여자 ID와 맞춘다. 1: 관리자, 3: 게스트, 4: 나간 회원, 5: 탈퇴 회원
const member = (tripId: string, index: number) => `${tripId}-member-${index}`;

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function transfer(
  transferId: string,
  sender: string,
  receiver: string,
  currency: CurrencyAmount['currency'],
  amount: string,
  receivedAt: string | null = null,
): SettlementTransfer {
  return {
    transferId,
    senderTripMemberId: sender,
    receiverTripMemberId: receiver,
    currency,
    amount,
    receivedAt,
    isReceivable: receivedAt === null,
  };
}

function createOngoingTripSettlements(): MockSettlement[] {
  const tripId = 'trip-ongoing';
  const m = (index: number) => member(tripId, index);
  const fixed: MockSettlement[] = [
    {
      // 원화 통합, 오늘 여러 건 중 첫 번째
      settlementId: 'settlement-krw',
      tripId,
      status: 'IN_PROGRESS',
      settlementMethod: 'KRW_UNIFIED',
      expenseCount: 4,
      createdAt: hoursAgo(1),
      totals: [{ currency: 'KRW', amount: '6789000.00' }],
      hasDeletedRecords: false,
      tripMemberIds: [m(2), m(1), m(3), m(6)],
      transfers: [
        transfer('t-krw-1', m(1), m(2), 'KRW', '120000.00'),
        transfer('t-krw-2', m(3), m(2), 'KRW', '80000.00'),
        transfer('t-krw-3', m(6), m(2), 'KRW', '45000.00'),
      ],
      mySendTotals: [{ currency: 'KRW', amount: '120000.00' }],
    },
    {
      // 통화별 정산(통화 3개), 같은 날짜 두 번째. 탈퇴한 참여자(5)가 나에게 보낼 송금이 있다.
      settlementId: 'settlement-by-currency',
      tripId,
      status: 'IN_PROGRESS',
      settlementMethod: 'BY_CURRENCY',
      expenseCount: 7,
      createdAt: hoursAgo(2),
      totals: [
        { currency: 'USD', amount: '88.00' },
        { currency: 'JPY', amount: '1000.00' },
        { currency: 'KRW', amount: '120000.00' },
      ],
      hasDeletedRecords: false,
      tripMemberIds: [m(1), m(2), m(5)],
      transfers: [
        transfer('t-cur-1', m(5), m(1), 'USD', '44.00'),
        transfer('t-cur-2', m(1), m(2), 'JPY', '500.00'),
        transfer('t-cur-3', m(1), m(2), 'KRW', '40000.00'),
      ],
      mySendTotals: [
        { currency: 'JPY', amount: '500.00' },
        { currency: 'KRW', amount: '40000.00' },
      ],
    },
    {
      // 받은 송금이 있어 취소할 수 없는 정산, 같은 날짜 세 번째. 나간 회원(4)이 나에게 보낼 송금이 있다.
      settlementId: 'settlement-received',
      tripId,
      status: 'IN_PROGRESS',
      settlementMethod: 'KRW_UNIFIED',
      expenseCount: 2,
      createdAt: hoursAgo(3),
      totals: [{ currency: 'KRW', amount: '400000.00' }],
      hasDeletedRecords: false,
      tripMemberIds: [m(1), m(2), m(3), m(4)],
      transfers: [
        transfer('t-rcv-1', m(2), m(1), 'KRW', '100000.00', hoursAgo(1)),
        transfer('t-rcv-2', m(3), m(1), 'KRW', '100000.00'),
        transfer('t-rcv-3', m(4), m(1), 'KRW', '100000.00'),
      ],
      mySendTotals: [],
    },
    {
      // 일부 기록이 삭제된 정산. 서버처럼 탈퇴 회원의 송금 관계는 지워져 있고, balance는 확정 당시 값을 유지한다.
      settlementId: 'settlement-deleted-records',
      tripId,
      status: 'COMPLETED',
      settlementMethod: 'KRW_UNIFIED',
      expenseCount: 3,
      createdAt: hoursAgo(30),
      totals: [{ currency: 'KRW', amount: '150000.00' }],
      hasDeletedRecords: true,
      tripMemberIds: [m(1), m(5), m(2)],
      transfers: [
        transfer('t-del-2', m(2), m(1), 'KRW', '50000.00', hoursAgo(10)),
      ],
      deletedTransfers: [transfer('t-del-1', m(5), m(1), 'KRW', '50000.00')],
      mySendTotals: [],
    },
    {
      // 내가 탈퇴 회원에게 보낼 송금이 지워진 정산. 카드는 없어도 보낼 돈은 남는다.
      settlementId: 'settlement-withdrawn-send',
      tripId,
      status: 'COMPLETED',
      settlementMethod: 'KRW_UNIFIED',
      expenseCount: 2,
      createdAt: hoursAgo(30.5),
      totals: [{ currency: 'KRW', amount: '24000.00' }],
      hasDeletedRecords: true,
      tripMemberIds: [m(5), m(1)],
      transfers: [],
      deletedTransfers: [transfer('t-wsend-1', m(1), m(5), 'KRW', '12000.00')],
      mySendTotals: [{ currency: 'KRW', amount: '12000.00' }],
    },
    {
      // 탈퇴 회원이 결제한 지출까지 지워진 통화별 정산. 지출 목록은 비어도 건수는 남는다.
      settlementId: 'settlement-withdrawn-expenses',
      tripId,
      status: 'COMPLETED',
      settlementMethod: 'BY_CURRENCY',
      expenseCount: 2,
      createdAt: hoursAgo(31),
      totals: [{ currency: 'USD', amount: '88.00' }],
      hasDeletedRecords: true,
      tripMemberIds: [m(5), m(1)],
      transfers: [],
      deletedTransfers: [transfer('t-wexp-1', m(1), m(5), 'USD', '44.00')],
      hasDeletedExpenses: true,
      mySendTotals: [{ currency: 'USD', amount: '44.00' }],
    },
    {
      // 내가 포함되지 않은 정산. 여행방 탭에는 보이고 내 정산 목록에는 없다.
      settlementId: 'settlement-without-me',
      tripId,
      status: 'IN_PROGRESS',
      settlementMethod: 'KRW_UNIFIED',
      expenseCount: 2,
      createdAt: hoursAgo(32),
      totals: [{ currency: 'KRW', amount: '90000.00' }],
      hasDeletedRecords: false,
      tripMemberIds: [m(2), m(5)],
      transfers: [transfer('t-other-1', m(5), m(2), 'KRW', '45000.00')],
      mySendTotals: [],
    },
    {
      settlementId: 'settlement-canceled',
      tripId,
      status: 'CANCELED',
      settlementMethod: 'BY_CURRENCY',
      expenseCount: 1,
      createdAt: hoursAgo(54),
      totals: [{ currency: 'USD', amount: '30.00' }],
      hasDeletedRecords: false,
      tripMemberIds: [m(1), m(2)],
      transfers: [transfer('t-can-1', m(1), m(2), 'USD', '15.00')],
      mySendTotals: [{ currency: 'USD', amount: '15.00' }],
    },
  ];
  // 20건이 넘어 페이지가 나뉘도록 하루 두 건씩 지난 정산을 채운다.
  const past = Array.from({ length: 22 }, (_, index): MockSettlement => {
    const amount = `${(index + 1) * 10000}.00`;
    return {
      settlementId: `settlement-past-${index + 1}`,
      tripId,
      status: 'COMPLETED',
      settlementMethod: 'KRW_UNIFIED',
      expenseCount: index + 1,
      createdAt: hoursAgo(72 + Math.floor(index / 2) * 24 + (index % 2)),
      totals: [{ currency: 'KRW', amount }],
      hasDeletedRecords: false,
      tripMemberIds: [m(1), m(2)],
      transfers: [
        transfer(`t-past-${index + 1}`, m(2), m(1), 'KRW', amount, hoursAgo(1)),
      ],
      mySendTotals: [],
    };
  });
  return [...fixed, ...past];
}

const mockSettlements: MockSettlement[] = createOngoingTripSettlements();

function toSummary(settlement: MockSettlement): SettlementSummary {
  return {
    settlementId: settlement.settlementId,
    tripId: settlement.tripId,
    status: settlement.status,
    settlementMethod: settlement.settlementMethod,
    expenseCount: settlement.expenseCount,
    createdAt: settlement.createdAt,
    totals: settlement.totals,
    mySendTotals: settlement.mySendTotals,
  };
}

function toDetail(settlement: MockSettlement): SettlementDetail {
  const {
    mySendTotals: _,
    deletedTransfers: _deleted,
    hasDeletedExpenses,
    ...detail
  } = settlement;
  return detail;
}

const MOCK_USD_RATE = 1400n;

function toCents(amount: string) {
  return parseDecimal(amount) ?? 0n;
}

// 원화는 원 단위로 내려온다고 가정하고, 나눗셈으로 생긴 소수점을 버린다.
function toWholeWon(cents: bigint) {
  return cents - (cents % 100n);
}

function toSignedAmount(cents: bigint) {
  return cents < 0n ? `-${decimalString(-cents)}` : decimalString(cents);
}

function sumTransfers(
  transfers: SettlementTransfer[],
  predicate: (item: SettlementTransfer) => boolean,
) {
  return transfers
    .filter(predicate)
    .reduce((sum, item) => sum + toCents(item.amount), 0n);
}

// 잔액은 송금에서 거꾸로 계산하고, 부담액은 인원수로 나눠 목 화면에 그럴듯한 값을 채운다.
function toMockBalances(
  settlement: MockSettlement,
): SettlementStatement['balances'] {
  const memberCount = BigInt(settlement.tripMemberIds.length);
  const confirmedTransfers = [
    ...settlement.transfers,
    ...(settlement.deletedTransfers ?? []),
  ];
  return settlement.totals.flatMap(({ currency, amount }) =>
    settlement.tripMemberIds.map((tripMemberId) => {
      const transfers = confirmedTransfers.filter(
        (item) => item.currency === currency,
      );
      const balance =
        sumTransfers(
          transfers,
          (item) => item.receiverTripMemberId === tripMemberId,
        ) -
        sumTransfers(
          transfers,
          (item) => item.senderTripMemberId === tripMemberId,
        );
      const share =
        currency === 'KRW'
          ? toWholeWon(toCents(amount) / memberCount)
          : toCents(amount) / memberCount;
      const paid = share + balance;
      return {
        tripMemberId,
        currency,
        paidAmount: decimalString(paid > 0n ? paid : 0n),
        shareAmount: decimalString(share),
        balance: toSignedAmount(balance),
      };
    }),
  );
}

function countMockExpenses(settlement: MockSettlement, currencyIndex: number) {
  return Math.max(
    0,
    Math.ceil(
      (settlement.expenseCount - currencyIndex) / settlement.totals.length,
    ),
  );
}

function toMockTotals(
  settlement: MockSettlement,
): SettlementStatement['totals'] {
  return settlement.totals.map((total, index) => ({
    ...total,
    expenseCount: countMockExpenses(settlement, index),
  }));
}

// 원화 통합 정산은 달러 지출을 섞어 환율과 외화 금액이 보이게 하고, 마지막 지출은 정산서 주인이 부담하지 않은 지출로 둔다.
function toMockExpenses(
  settlement: MockSettlement,
): SettlementStatement['expenses'] {
  if (settlement.hasDeletedExpenses) return [];
  const isUnified = settlement.settlementMethod === 'KRW_UNIFIED';
  const memberCount = BigInt(settlement.tripMemberIds.length);
  const names = ['숙소 예약', '저녁 식사', '택시', '박물관 입장권', '카페'];
  return Array.from({ length: settlement.expenseCount }, (_, index) => {
    const total = settlement.totals[index % settlement.totals.length];
    const currency = total?.currency ?? 'KRW';
    const currencyIndex = index % settlement.totals.length;
    const sameCurrencyCount = BigInt(
      countMockExpenses(settlement, currencyIndex),
    );
    const isKrwValue = isUnified || currency === 'KRW';
    const roundKrw = (cents: bigint) =>
      isKrwValue ? toWholeWon(cents) : cents;
    const amountCents = roundKrw(
      toCents(total?.amount ?? '0.00') / sameCurrencyCount,
    );
    const isUsdInUnified = isUnified && index % 2 === 1;
    const isNotShared =
      settlement.expenseCount > 1 && index === settlement.expenseCount - 1;
    const shareCents = isNotShared ? 0n : roundKrw(amountCents / memberCount);
    const rate = currency === 'KRW' ? 1n : MOCK_USD_RATE;
    return {
      expenseId: `${settlement.settlementId}-expense-${index + 1}`,
      name: names[index % names.length] ?? '지출',
      paidDate: getSettlementLocalDate(settlement.createdAt),
      paymentMethod:
        (['CARD', 'CASH', 'TRAVEL_CARD'] as const)[index % 3] ?? 'CARD',
      currency: isUsdInUnified ? 'USD' : currency,
      exchangeRate: isUsdInUnified
        ? decimalString(MOCK_USD_RATE * 100n)
        : decimalString(rate * 100n),
      amount: isUsdInUnified
        ? decimalString(amountCents / MOCK_USD_RATE)
        : decimalString(amountCents),
      shareAmount: isUsdInUnified
        ? decimalString(shareCents / MOCK_USD_RATE)
        : decimalString(shareCents),
      amountKrw: decimalString(isUnified ? amountCents : amountCents * rate),
      shareAmountKrw: decimalString(isUnified ? shareCents : shareCents * rate),
      payerTripMemberId: settlement.tripMemberIds[0] ?? '',
    };
  });
}

function toStatementParticipants(
  settlement: MockSettlement,
): SettlementStatement['participants'] {
  const participants = findMockTripParticipants(settlement.tripId);
  return settlement.tripMemberIds.map((tripMemberId) => {
    const participant = participants.find(
      (item) => item.tripMemberId === tripMemberId,
    );
    // 여행에서 지워진 참여자는 서버가 탈퇴 참여자로 내려준다고 보고 맞춘다.
    return participant
      ? {
          tripMemberId,
          tripNickname: participant.tripNickname,
          participantStatus: participant.participantStatus,
        }
      : {
          tripMemberId,
          tripNickname: '탈퇴한 사용자',
          participantStatus: 'WITHDRAWN',
        };
  });
}

function toStatement(
  settlement: MockSettlement,
  tripMemberId: string,
): SettlementStatement {
  const {
    mySendTotals: _,
    tripMemberIds: _ids,
    deletedTransfers: _deleted,
    hasDeletedExpenses,
    ...rest
  } = settlement;
  return {
    ...rest,
    totals: toMockTotals(settlement),
    tripName: findMockTrip(settlement.tripId)?.name ?? '',
    tripMemberId,
    participants: toStatementParticipants(settlement),
    balances: toMockBalances(settlement),
    transfers: settlement.transfers.filter(
      (item) =>
        item.senderTripMemberId === tripMemberId ||
        item.receiverTripMemberId === tripMemberId,
    ),
    expenses: toMockExpenses(settlement),
  };
}

function findSettlement(
  config: InternalAxiosRequestConfig,
  tripId: string,
  settlementId: string,
) {
  const settlement = mockSettlements.find(
    (item) => item.tripId === tripId && item.settlementId === settlementId,
  );
  if (!settlement) {
    throw toApiError(
      config,
      404,
      'COMMON_NOT_FOUND',
      '정산을 찾을 수 없습니다.',
    );
  }
  return settlement;
}

function handleListSettlements(
  config: InternalAxiosRequestConfig,
  tripId: string,
) {
  const page = Number(config.params?.page ?? 0);
  const size = Number(config.params?.size ?? 20);
  const status = config.params?.status as SettlementStatus | undefined;
  const items = mockSettlements
    .filter(
      (item) =>
        item.tripId === tripId &&
        (status === undefined || item.status === status),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const start = page * size;

  return toResponse(config, {
    data: items.slice(start, start + size).map(toSummary),
    page: {
      page,
      size,
      totalElements: items.length,
      hasNext: start + size < items.length,
    },
  });
}

// 목에서는 각 여행의 첫 참여자(관리자)를 나로 본다.
function getMyTripMemberId(tripId: string) {
  return member(tripId, 1);
}

function handleListMySettlements(config: InternalAxiosRequestConfig) {
  const tripId = config.params?.tripId as string | undefined;
  const page = Number(config.params?.page ?? 0);
  const size = Number(config.params?.size ?? 20);
  const status = config.params?.status as SettlementStatus | undefined;
  const items = mockSettlements
    .filter(
      (item) =>
        (tripId === undefined || item.tripId === tripId) &&
        item.tripMemberIds.includes(getMyTripMemberId(item.tripId)) &&
        (status === undefined || item.status === status),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const start = page * size;

  return toResponse(config, {
    data: items.slice(start, start + size).map(toStatementSummary),
    page: {
      page,
      size,
      totalElements: items.length,
      hasNext: start + size < items.length,
    },
  });
}

function handleGetMyStatement(
  config: InternalAxiosRequestConfig,
  settlementId: string,
) {
  const settlement = mockSettlements.find(
    (item) =>
      item.settlementId === settlementId &&
      item.tripMemberIds.includes(getMyTripMemberId(item.tripId)),
  );
  if (!settlement) {
    throw toApiError(
      config,
      404,
      'COMMON_NOT_FOUND',
      '정산을 찾을 수 없습니다.',
    );
  }
  return toResponse(config, {
    data: toStatement(settlement, getMyTripMemberId(settlement.tripId)),
  });
}

function toStatementSummary(settlement: MockSettlement): StatementSummary {
  const trip = findMockTrip(settlement.tripId);
  return {
    ...toSummary(settlement),
    tripName: trip?.name ?? '',
    tripStartDate: trip?.startDate ?? '',
    tripEndDate: trip?.endDate ?? '',
    tripMemberId: getMyTripMemberId(settlement.tripId),
  };
}

function handleCancel(
  config: InternalAxiosRequestConfig,
  settlement: MockSettlement,
) {
  const hasReceived = settlement.transfers.some(
    (item) => item.receivedAt !== null,
  );
  if (settlement.status !== 'IN_PROGRESS' || hasReceived) {
    throw toApiError(
      config,
      409,
      'SETTLEMENT_CANCELLATION_NOT_ALLOWED',
      '정산을 취소할 수 없습니다.',
    );
  }
  settlement.status = 'CANCELED';
  settlement.transfers = settlement.transfers.map((item) => ({
    ...item,
    isReceivable: false,
  }));
  return toResponse(config, {
    data: { settlementId: settlement.settlementId, status: settlement.status },
  });
}

function handleReceive(
  config: InternalAxiosRequestConfig,
  settlement: MockSettlement,
  transferId: string,
) {
  const target = settlement.transfers.find(
    (item) => item.transferId === transferId,
  );
  if (!target || !target.isReceivable) {
    throw toApiError(
      config,
      409,
      'SETTLEMENT_RECEIPT_NOT_ALLOWED',
      '받음 처리를 할 수 없습니다.',
    );
  }
  target.receivedAt = new Date().toISOString();
  target.isReceivable = false;
  if (settlement.transfers.every((item) => item.receivedAt !== null)) {
    settlement.status = 'COMPLETED';
  }
  return toResponse(config, {
    data: {
      transferId,
      receivedAt: target.receivedAt,
      settlementId: settlement.settlementId,
      status: settlement.status,
    },
  });
}

const myListPath = '/api/v1/me/settlement-statements';
const myStatementPathPattern =
  /^\/api\/v1\/me\/settlement-statements\/([^/]+)$/;
const listPathPattern = /^\/api\/v1\/trips\/([^/]+)\/settlements$/;
const detailPathPattern = /^\/api\/v1\/trips\/([^/]+)\/settlements\/([^/]+)$/;
const statementPathPattern =
  /^\/api\/v1\/trips\/([^/]+)\/settlements\/([^/]+)\/statements\/([^/]+)$/;
const cancelPathPattern =
  /^\/api\/v1\/trips\/([^/]+)\/settlements\/([^/]+)\/cancel$/;
const receiptPathPattern =
  /^\/api\/v1\/trips\/([^/]+)\/settlements\/([^/]+)\/transfers\/([^/]+)\/receipt-confirmation$/;

function decodeMatch(match: RegExpMatchArray) {
  return match.slice(1).map((value) => decodeURIComponent(value));
}

const settlementMockAdapter: AxiosAdapter = async (config) => {
  const url = config.url ?? '';

  if (url === myListPath) return handleListMySettlements(config);

  const myStatementMatch = url.match(myStatementPathPattern);
  if (myStatementMatch) {
    const [settlementId = ''] = decodeMatch(myStatementMatch);
    return handleGetMyStatement(config, settlementId);
  }

  const listMatch = url.match(listPathPattern);
  if (listMatch) {
    const [tripId = ''] = decodeMatch(listMatch);
    return handleListSettlements(config, tripId);
  }

  const statementMatch = url.match(statementPathPattern);
  if (statementMatch) {
    const [tripId = '', settlementId = '', tripMemberId = ''] =
      decodeMatch(statementMatch);
    const settlement = findSettlement(config, tripId, settlementId);
    return toResponse(config, { data: toStatement(settlement, tripMemberId) });
  }

  const cancelMatch = url.match(cancelPathPattern);
  if (cancelMatch) {
    const [tripId = '', settlementId = ''] = decodeMatch(cancelMatch);
    return handleCancel(config, findSettlement(config, tripId, settlementId));
  }

  const receiptMatch = url.match(receiptPathPattern);
  if (receiptMatch) {
    const [tripId = '', settlementId = '', transferId = ''] =
      decodeMatch(receiptMatch);
    return handleReceive(
      config,
      findSettlement(config, tripId, settlementId),
      transferId,
    );
  }

  const detailMatch = url.match(detailPathPattern);
  const [tripId = '', settlementId = ''] = detailMatch
    ? decodeMatch(detailMatch)
    : [];
  return toResponse(config, {
    data: toDetail(findSettlement(config, tripId, settlementId)),
  });
};

// 정산 준비·확정 API(POST 목록 경로, /preparation 등)는 목으로 가로채지 않는다.
function isSettlementRequest(config: InternalAxiosRequestConfig) {
  const url = config.url ?? '';
  const method = config.method?.toLowerCase() ?? '';

  if (method === 'get') {
    return (
      url === myListPath ||
      myStatementPathPattern.test(url) ||
      listPathPattern.test(url) ||
      detailPathPattern.test(url) ||
      statementPathPattern.test(url)
    );
  }
  return (
    method === 'post' &&
    (cancelPathPattern.test(url) || receiptPathPattern.test(url))
  );
}

let isEnabled = false;

export function enableSettlementApiMocking() {
  if (isEnabled) return;

  apiClient.interceptors.request.use((config) => {
    if (isSettlementRequest(config)) {
      config.adapter = settlementMockAdapter;
    }
    return config;
  });
  isEnabled = true;
}
