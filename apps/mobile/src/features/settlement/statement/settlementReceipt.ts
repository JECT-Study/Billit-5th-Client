import type {
  ReceiptConfirmation,
  SettlementStatement,
  SettlementTransfer,
} from '@/features/settlement/settlementSchema';
import { isMyStatement } from '@/features/settlement/statement/settlementStatement';
import { parseApiError } from '@/lib/apiError';

const RECEIVE_TRANSFER_FAILED_MESSAGE =
  '받았어요로 표시하지 못했어요. 다시 시도해주세요.';

type ReceiveTransferInput = {
  transfer: SettlementTransfer;
  statement: Pick<SettlementStatement, 'tripMemberId' | 'status'>;
  myTripMemberId: string | null;
};

export function canReceiveTransfer({
  transfer,
  statement,
  myTripMemberId,
}: ReceiveTransferInput) {
  return (
    isMyStatement(statement, myTripMemberId) &&
    transfer.receiverTripMemberId === myTripMemberId &&
    transfer.isReceivable &&
    transfer.receivedAt === null &&
    statement.status === 'IN_PROGRESS'
  );
}

function isWaitingForReceipt({
  transfer,
  statement,
  myTripMemberId,
}: ReceiveTransferInput) {
  return (
    isMyStatement(statement, myTripMemberId) &&
    transfer.senderTripMemberId === myTripMemberId &&
    transfer.receivedAt === null &&
    statement.status === 'IN_PROGRESS'
  );
}

export type ReceiveCheckState =
  'received' | 'receivable' | 'waiting' | 'disabled';

export function getReceiveCheckState(
  input: ReceiveTransferInput,
): ReceiveCheckState {
  if (input.transfer.receivedAt !== null) return 'received';
  if (canReceiveTransfer(input)) return 'receivable';
  return isWaitingForReceipt(input) ? 'waiting' : 'disabled';
}

export function applyReceiptConfirmation(
  statement: SettlementStatement,
  receipt: ReceiptConfirmation,
): SettlementStatement {
  if (statement.settlementId !== receipt.settlementId) return statement;
  return {
    ...statement,
    status: receipt.status,
    transfers: statement.transfers.map((transfer) =>
      transfer.transferId === receipt.transferId
        ? { ...transfer, receivedAt: receipt.receivedAt, isReceivable: false }
        : transfer,
    ),
  };
}

export function isReceiptConflictError(error: unknown) {
  return parseApiError(error)?.status === 409;
}

export function getReceiveTransferErrorMessage(error: unknown) {
  return parseApiError(error)?.message ?? RECEIVE_TRANSFER_FAILED_MESSAGE;
}
