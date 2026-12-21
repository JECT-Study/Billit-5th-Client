import { logEvent } from '@react-native-firebase/analytics';

import {
  toSettlementType,
  trackSettlementConfirmed,
  trackSettlementPreview,
  trackSettlementStart,
  trackStatementShare,
  trackStatementView,
  trackTransferReceived,
} from '@/features/settlement/settlementTracking';
import type {
  ReceiptConfirmation,
  SettlementConfirmation,
  SettlementStatement,
} from '@/features/settlement/settlementSchema';
import { setAnalyticsEnabled } from '@/lib/analytics';

jest.mock('@/lib/telemetry', () => ({
  getTelemetryEnvironment: jest.fn(() => 'preview'),
}));

function confirmation(settlementId: string) {
  return {
    settlementId,
    settlementMethod: 'KRW_UNIFIED',
    status: 'IN_PROGRESS',
  } as SettlementConfirmation;
}

const statement = {
  settlementId: '900',
  settlementMethod: 'BY_CURRENCY',
  createdAt: '2026-11-05T03:00:00Z',
} as SettlementStatement;

function receipt(status: ReceiptConfirmation['status']): ReceiptConfirmation {
  return {
    transferId: '1',
    receivedAt: '2026-11-06T03:00:41.600Z',
    settlementId: '900',
    status,
  };
}

function expectEvent(name: string, params: object) {
  expect(logEvent).toHaveBeenCalledWith(expect.anything(), name, params);
}

beforeAll(() => setAnalyticsEnabled(true));

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: 0 });
});

afterEach(() => {
  jest.useRealTimers();
});

it('정산 방식을 GA4 값으로 바꾼다', () => {
  expect(toSettlementType('KRW_UNIFIED')).toBe('krw_unified');
  expect(toSettlementType('BY_CURRENCY')).toBe('by_currency');
});

it('정산 시작과 미리보기를 지출 수와 함께 기록한다', () => {
  trackSettlementStart(3);
  trackSettlementPreview(3);

  expectEvent('start_settlement', { expense_count: 3 });
  expectEvent('view_settlement_preview', { expense_count: 3 });
});

it('정산 확정을 시작부터 걸린 시간과 함께 기록한다', () => {
  jest.setSystemTime(90_400);
  trackSettlementConfirmed(confirmation('100'), 0);

  expectEvent('confirm_settlement', {
    settlement_type: 'krw_unified',
    elapsed_sec: 90,
  });
});

it('같은 정산의 확정은 한 번만 기록한다', () => {
  trackSettlementConfirmed(confirmation('101'), 0);
  trackSettlementConfirmed(confirmation('101'), 0);

  expect(logEvent).toHaveBeenCalledTimes(1);
});

it('시작 시각이 없으면 확정을 기록하지 않는다', () => {
  trackSettlementConfirmed(confirmation('102'), null);

  expect(logEvent).not.toHaveBeenCalled();
});

it('정산서 조회와 공유 방식을 기록한다', () => {
  trackStatementView('BY_CURRENCY');
  trackStatementShare('save_image');

  expectEvent('view_settlement_statement', { settlement_type: 'by_currency' });
  expectEvent('share_settlement_statement', { share_method: 'save_image' });
});

it('정산이 완료되면 정산 생성부터 받음 확인까지 걸린 시간을 기록한다', () => {
  trackTransferReceived(receipt('COMPLETED'), statement);

  expectEvent('confirm_receipt_payment', { settlement_type: 'by_currency' });
  expectEvent('complete_settlement', {
    settlement_type: 'by_currency',
    elapsed_sec: 86_442,
  });
});

it('정산이 끝나지 않았으면 받음 확인만 기록한다', () => {
  trackTransferReceived(receipt('IN_PROGRESS'), statement);

  expect(logEvent).toHaveBeenCalledTimes(1);
  expectEvent('confirm_receipt_payment', { settlement_type: 'by_currency' });
});

it('정산서를 모르면 받음 확인을 기록하지 않는다', () => {
  trackTransferReceived(receipt('COMPLETED'), undefined);

  expect(logEvent).not.toHaveBeenCalled();
});
