import { useMutation, useQueryClient } from '@tanstack/react-query';

import { expenseKeys } from '@/features/expense/expenseKeys';
import { settlementKeys } from '@/features/settlement/settlementKeys';
import { cancelSettlement } from '@/features/settlement/services/settlementApi';
import { tripKeys } from '@/features/trip/tripKeys';

export function useCancelSettlementMutation(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settlementId: string) =>
      cancelSettlement(tripId, settlementId),
    onSuccess: (_, settlementId) => {
      void queryClient.invalidateQueries({ queryKey: settlementKeys.lists() });
      void queryClient.invalidateQueries({
        queryKey: settlementKeys.myLists(),
      });
      void queryClient.invalidateQueries({
        queryKey: settlementKeys.detail(tripId, settlementId),
      });
      void queryClient.invalidateQueries({
        queryKey: settlementKeys.statements(tripId, settlementId),
      });
      void queryClient.invalidateQueries({
        queryKey: settlementKeys.myStatement(settlementId),
      });
      void queryClient.invalidateQueries({ queryKey: tripKeys.detail(tripId) });
      // 묶여 있던 지출의 정산 잠금이 풀리므로 목록뿐 아니라 지출 상세도 새로 받는다.
      void queryClient.invalidateQueries({
        queryKey: expenseKeys.trip(tripId),
      });
    },
  });
}
