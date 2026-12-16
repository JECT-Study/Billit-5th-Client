import { useMutation, useQueryClient } from '@tanstack/react-query';

import { settlementKeys } from '@/features/settlement/settlementKeys';
import type { SettlementStatement } from '@/features/settlement/settlementSchema';
import { receiveTransfer } from '@/features/settlement/services/settlementApi';
import { applyReceiptConfirmation } from '@/features/settlement/statement/settlementReceipt';
import { tripKeys } from '@/features/trip/tripKeys';

export function useReceiveTransferMutation(
  tripId: string,
  settlementId: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (transferId: string) =>
      receiveTransfer(tripId, settlementId, transferId),
    onSuccess: (receipt) => {
      for (const queryKey of [
        settlementKeys.statements(tripId, settlementId),
        settlementKeys.myStatement(settlementId),
      ]) {
        queryClient.setQueriesData<SettlementStatement>(
          { queryKey },
          (statement) =>
            statement
              ? applyReceiptConfirmation(statement, receipt)
              : statement,
        );
        void queryClient.invalidateQueries({ queryKey });
      }
      void queryClient.invalidateQueries({
        queryKey: settlementKeys.detail(tripId, settlementId),
      });
      void queryClient.invalidateQueries({ queryKey: settlementKeys.lists() });
      void queryClient.invalidateQueries({
        queryKey: settlementKeys.myLists(),
      });
      void queryClient.invalidateQueries({ queryKey: tripKeys.detail(tripId) });
    },
  });
}
