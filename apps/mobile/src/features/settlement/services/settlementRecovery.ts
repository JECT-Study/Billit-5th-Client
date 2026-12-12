import {
  getPreparation,
  getSettlementDetail,
} from '@/features/settlement/services/settlementApi';
import type {
  Preparation,
  SettlementConfirmation,
  SettlementMethod,
} from '@/features/settlement/settlementSchema';
import { parseApiError } from '@/lib/apiError';

type ConfirmationResult =
  | { status: 'confirmed'; detail: SettlementConfirmation }
  | { status: 'draft'; lastMethod: SettlementMethod | null }
  | { status: 'invalid' };

// 확정 응답을 받지 못했을 때는 서버 상태를 먼저 확인한다. DRAFT는 상세 조회에서 404다.
export async function checkSettlementConfirmation(
  tripId: string,
  preparation: Preparation,
): Promise<ConfirmationResult> {
  try {
    const detail = await getSettlementDetail(tripId, preparation.settlementId);
    return { status: 'confirmed', detail };
  } catch (error) {
    if (parseApiError(error)?.status !== 404) throw error;
  }

  try {
    const view = await getPreparation(tripId, preparation);
    return { status: 'draft', lastMethod: view.settlementMethod };
  } catch (error) {
    const status = parseApiError(error)?.status;
    if (status !== 404 && status !== 409) throw error;
  }

  // 첫 상세 조회와 준비 조회 사이에 확정됐을 수 있으므로 한 번 더 확인한다.
  try {
    const detail = await getSettlementDetail(tripId, preparation.settlementId);
    return { status: 'confirmed', detail };
  } catch (error) {
    if (parseApiError(error)?.status !== 404) throw error;
    return { status: 'invalid' };
  }
}
