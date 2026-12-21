import type {
  ReceiptConfirmation,
  SettlementConfirmation,
  SettlementMethod,
  SettlementStatement,
} from '@/features/settlement/settlementSchema';
import {
  toElapsedSec,
  trackEvent,
  type SettlementType,
  type ShareMethod,
} from '@/lib/analytics';

// confirm()의 실패 처리와 결과 확인이 같은 정산으로 다시 들어올 수 있다
let lastConfirmedSettlementId: string | null = null;

export function toSettlementType(method: SettlementMethod): SettlementType {
  return method === 'KRW_UNIFIED' ? 'krw_unified' : 'by_currency';
}

export function trackSettlementStart(expenseCount: number) {
  trackEvent('start_settlement', { expense_count: expenseCount });
}

export function trackSettlementPreview(expenseCount: number) {
  trackEvent('view_settlement_preview', { expense_count: expenseCount });
}

export function trackSettlementConfirmed(
  detail: SettlementConfirmation,
  startedAt: number | null,
) {
  if (detail.settlementId === lastConfirmedSettlementId) return;
  lastConfirmedSettlementId = detail.settlementId;
  // 시작 시각을 저장하기 전에 준비한 정산은 start_settlement도 없으므로 확정도 세지 않는다
  if (startedAt === null) return;

  trackEvent('confirm_settlement', {
    settlement_type: toSettlementType(detail.settlementMethod),
    elapsed_sec: toElapsedSec(startedAt),
  });
}

export function trackStatementView(method: SettlementMethod) {
  trackEvent('view_settlement_statement', {
    settlement_type: toSettlementType(method),
  });
}

export function trackStatementShare(shareMethod: ShareMethod) {
  trackEvent('share_settlement_statement', { share_method: shareMethod });
}

export function trackTransferReceived(
  receipt: ReceiptConfirmation,
  statement: SettlementStatement | undefined,
) {
  if (!statement) return;

  const settlementType = toSettlementType(statement.settlementMethod);
  trackEvent('confirm_receipt_payment', { settlement_type: settlementType });
  if (receipt.status !== 'COMPLETED') return;

  trackEvent('complete_settlement', {
    settlement_type: settlementType,
    elapsed_sec: Math.round(
      (Date.parse(receipt.receivedAt) - Date.parse(statement.createdAt)) / 1000,
    ),
  });
}
