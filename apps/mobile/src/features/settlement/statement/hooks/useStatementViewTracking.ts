import { useEffect, useRef } from 'react';

import type { SettlementStatement } from '@/features/settlement/settlementSchema';
import { trackStatementView } from '@/features/settlement/settlementTracking';

// 재진입 횟수는 screen_view가 세므로 refetch나 포커스 복귀 때는 다시 보내지 않는다
export function useStatementViewTracking(
  statement: SettlementStatement | undefined,
) {
  const hasTracked = useRef(false);

  useEffect(() => {
    if (!statement || hasTracked.current) return;
    hasTracked.current = true;
    trackStatementView(statement.settlementMethod);
  }, [statement]);
}
