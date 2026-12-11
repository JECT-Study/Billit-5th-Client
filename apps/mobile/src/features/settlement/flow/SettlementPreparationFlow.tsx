import { router, Stack } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import type { ReactNode } from 'react';

import { SettlementMethodScreen } from '@/features/settlement/components/SettlementMethodScreen';
import { SettlementPreviewScreen } from '@/features/settlement/components/SettlementPreviewScreen';
import { useCurrentMemberId } from '@/features/expense/creation/hooks/useCurrentMemberId';
import { SessionExpiredError } from '@/features/auth/services/tokenRefresh';
import {
  cancelPreparation,
  confirmSettlement,
  extendPreparation,
  previewSettlement,
  type SettlementMethod,
} from '@/features/settlement/services/settlementApi';
import { clearSavedPreparation } from '@/features/settlement/services/settlementPreparationStorage';
import { checkSettlementConfirmation } from '@/features/settlement/services/settlementRecovery';
import type {
  Preparation,
  SettlementDetail,
  SettlementPreview,
} from '@/features/settlement/settlementSchema';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import { parseApiError } from '@/lib/apiError';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Toast } from '@/shared/ui/Toast';

type Props = {
  trip: TripDetail;
  preparation: Preparation | null;
  initialMethod: SettlementMethod | null;
  onExit: (message?: string, wasCanceled?: boolean) => void;
  onConfirmed: (detail: SettlementDetail) => void;
  children: ReactNode;
};
type Flow = {
  trip: TripDetail;
  preparation: Preparation | null;
  initialMethod: SettlementMethod | null;
  totals: SettlementPreview['totals'] | null;
  preview: SettlementPreview | null;
  isBusy: boolean;
  isLoadError: boolean;
  message: string | null;
  clearMessage: () => void;
  retry: () => void;
  loadPreview: (method: SettlementMethod) => Promise<SettlementPreview | null>;
  showPreview: (result: SettlementPreview) => void;
  confirm: () => Promise<void>;
  checkConfirmation: () => Promise<void>;
  isConfirmationUncertain: boolean;
  onMethodMount: () => () => void;
  release: () => Promise<boolean>;
};
const FlowContext = createContext<Flow | null>(null);
export function useSettlementFlow() {
  const flow = useContext(FlowContext);
  if (!flow) throw new Error('정산 준비 컨텍스트가 없습니다.');
  return flow;
}

export function SettlementPreparationFlowProvider({
  trip,
  preparation,
  initialMethod,
  onExit,
  onConfirmed,
  children,
}: Props) {
  const [totals, setTotals] = useState<SettlementPreview['totals'] | null>(
    null,
  );
  const [preview, setPreview] = useState<SettlementPreview | null>(null);
  const [isBusy, setBusy] = useState(false);
  const [isLoadError, setLoadError] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isConfirmationUncertain, setConfirmationUncertain] = useState(false);
  const active = useRef(false);
  const lockExpiry = useRef('');
  const inFlight = useRef(false);
  const actionInFlight = useRef(false);
  const methodCount = useRef(0);
  const releaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cleanupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const releasePromise = useRef<Promise<boolean> | null>(null);
  const exitRef = useRef(onExit);
  const confirmedRef = useRef(onConfirmed);
  useEffect(() => {
    exitRef.current = onExit;
    confirmedRef.current = onConfirmed;
  }, [onExit, onConfirmed]);

  const resetToSelection = useCallback(
    (notice: string) => {
      if (!active.current) return;
      active.current = false;
      exitRef.current(notice);
      router.dismissTo({
        pathname: '/trips/[tripId]/settlements/new',
        params: { tripId: trip.tripId },
      });
    },
    [trip.tripId],
  );
  const handleInvalid = useCallback(() => {
    resetToSelection('정산 준비 시간이 지났어요. 다시 선택해주세요.');
  }, [resetToSelection]);
  const handleError = useCallback(
    (error: unknown) => {
      const apiError = parseApiError(error);
      if (apiError?.code === 'SETTLEMENT_PREPARATION_INVALID') handleInvalid();
      else if (apiError?.status === 403)
        resetToSelection('정산을 진행할 권한이 없어요.');
      else if (apiError?.status === 404)
        resetToSelection('정산 준비를 찾을 수 없어요. 다시 선택해주세요.');
      else if (apiError?.status === 400)
        setMessage('요청이 올바르지 않아요. 정산 대상을 다시 확인해주세요.');
      else setMessage('요청에 실패했어요. 다시 시도해주세요.');
    },
    [handleInvalid, resetToSelection],
  );

  const loadTotals = useCallback(async () => {
    if (!preparation) return;
    try {
      const result = await previewSettlement(
        trip.tripId,
        preparation,
        'BY_CURRENCY',
      );
      if (active.current) setTotals(result.totals);
    } catch (error) {
      if (active.current) {
        setLoadError(true);
        handleError(error);
      }
    }
  }, [trip.tripId, preparation, handleError]);

  useEffect(() => {
    if (!preparation) return;
    let isMounted = true;
    if (cleanupTimer.current) clearTimeout(cleanupTimer.current);
    active.current = true;
    lockExpiry.current = preparation.expiresAt;
    previewSettlement(trip.tripId, preparation, initialMethod ?? 'BY_CURRENCY')
      .then((result) => {
        if (isMounted && active.current) setTotals(result.totals);
      })
      .catch((error: unknown) => {
        if (isMounted && active.current) {
          setLoadError(true);
          handleError(error);
        }
      });
    return () => {
      isMounted = false;
      cleanupTimer.current = setTimeout(() => {
        if (!active.current || releasePromise.current) return;
        active.current = false;
        void cancelPreparation(trip.tripId, preparation)
          .then(() =>
            clearSavedPreparation(trip.tripId, preparation.settlementId),
          )
          .catch(() => {});
      }, 0);
    };
  }, [preparation, trip.tripId, handleError, initialMethod]);

  useEffect(() => {
    if (!preparation) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isStopped = false;
    const schedule = (delay: number) => {
      if (!isStopped) timer = setTimeout(() => void extend(), delay);
    };
    const extend = async () => {
      if (isStopped || !active.current || inFlight.current) return;
      if (Date.parse(lockExpiry.current) <= Date.now()) {
        handleInvalid();
        return;
      }
      if (AppState.currentState !== 'active') return;
      inFlight.current = true;
      try {
        const result = await extendPreparation(trip.tripId, preparation);
        lockExpiry.current = result.expiresAt;
        schedule(
          Math.max(1000, Date.parse(result.expiresAt) - Date.now() - 60000),
        );
      } catch (error) {
        const status = parseApiError(error)?.status;
        if (status === 403 || status === 404 || status === 409)
          handleError(error);
        else
          schedule(
            Math.min(
              10000,
              Math.max(0, Date.parse(lockExpiry.current) - Date.now()),
            ),
          );
      } finally {
        inFlight.current = false;
      }
    };
    schedule(
      Math.max(1000, Date.parse(preparation.expiresAt) - Date.now() - 60000),
    );
    const subscription = AppState.addEventListener('change', (state) => {
      if (timer) clearTimeout(timer);
      if (state === 'active') void extend();
    });
    return () => {
      isStopped = true;
      if (timer) clearTimeout(timer);
      subscription.remove();
    };
  }, [trip.tripId, preparation, handleInvalid, handleError]);

  const release = useCallback((): Promise<boolean> => {
    if (releasePromise.current) return releasePromise.current;
    if (!preparation || !active.current) return Promise.resolve(true);
    setBusy(true);
    const pending = cancelPreparation(trip.tripId, preparation)
      .then(() => {
        active.current = false;
        setTotals(null);
        setPreview(null);
        setLoadError(false);
        setMessage(null);
        exitRef.current(undefined, true);
        return true;
      })
      .catch((error: unknown) => {
        const status = parseApiError(error)?.status;
        // 403(권한 없음)도 더 진행할 수 없으므로 정상 종료로 본다.
        if (
          status === 403 ||
          status === 404 ||
          parseApiError(error)?.code === 'SETTLEMENT_PREPARATION_INVALID'
        ) {
          active.current = false;
          exitRef.current(
            status === 403 ? '정산을 진행할 권한이 없어요.' : undefined,
          );
          return true;
        }
        setMessage('정산 준비를 취소하지 못했어요. 다시 시도해주세요.');
        return false;
      })
      .finally(() => {
        releasePromise.current = null;
        setBusy(false);
      });
    releasePromise.current = pending;
    return pending;
  }, [preparation, trip.tripId]);

  const onMethodMount = useCallback(() => {
    methodCount.current += 1;
    if (releaseTimer.current) clearTimeout(releaseTimer.current);
    return () => {
      methodCount.current -= 1;
      releaseTimer.current = setTimeout(() => {
        if (methodCount.current || !active.current || !preparation) return;
        void release();
      }, 0);
    };
  }, [preparation, release]);

  async function loadPreview(method: SettlementMethod) {
    if (!preparation || actionInFlight.current) return null;
    actionInFlight.current = true;
    setBusy(true);
    try {
      const result = await previewSettlement(trip.tripId, preparation, method);
      return active.current ? result : null;
    } catch (error) {
      if (active.current) handleError(error);
      return null;
    } finally {
      actionInFlight.current = false;
      setBusy(false);
    }
  }
  function showPreview(result: SettlementPreview) {
    if (!active.current) return;
    setPreview(result);
    router.push({
      pathname: '/trips/[tripId]/settlements/new/preview',
      params: { tripId: trip.tripId },
    });
  }
  function finishConfirmation(detail: SettlementDetail) {
    if (detail.status === 'CANCELED') {
      resetToSelection('이미 취소된 정산이에요.');
      return;
    }
    active.current = false;
    setConfirmationUncertain(false);
    confirmedRef.current(detail);
    router.replace({
      pathname: '/trips/[tripId]/settlements/new/complete',
      params: { tripId: trip.tripId },
    });
  }
  async function reconcileConfirmation() {
    if (!preparation) return;
    try {
      const result = await checkSettlementConfirmation(
        trip.tripId,
        preparation,
      );
      if (result.status === 'confirmed') {
        finishConfirmation(result.detail);
      } else if (result.status === 'invalid') {
        handleInvalid();
      } else {
        if (preview && result.lastMethod !== preview.settlementMethod) {
          const updated = await previewSettlement(
            trip.tripId,
            preparation,
            preview.settlementMethod,
          );
          if (active.current) setPreview(updated);
          setMessage('정산 미리보기를 다시 확인해주세요.');
        } else setMessage('정산이 아직 확정되지 않았어요. 다시 시도해주세요.');
        setConfirmationUncertain(false);
      }
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      const status = parseApiError(error)?.status;
      if (status === 403 || status === 404 || status === 409)
        handleError(error);
      else setMessage('정산 결과를 확인하지 못했어요. 다시 확인해주세요.');
    }
  }
  async function checkConfirmation() {
    if (!preparation || actionInFlight.current) return;
    actionInFlight.current = true;
    setBusy(true);
    try {
      await reconcileConfirmation();
    } finally {
      actionInFlight.current = false;
      setBusy(false);
    }
  }
  async function confirm() {
    if (
      !preparation ||
      !preview ||
      actionInFlight.current ||
      isConfirmationUncertain
    )
      return;
    actionInFlight.current = true;
    setBusy(true);
    try {
      const detail = await confirmSettlement(
        trip.tripId,
        preparation,
        preview.settlementMethod,
      );
      finishConfirmation(detail);
    } catch (error) {
      const apiError = parseApiError(error);
      if (apiError?.code === 'SETTLEMENT_PREVIEW_MISMATCH') {
        try {
          const result = await previewSettlement(
            trip.tripId,
            preparation,
            preview.settlementMethod,
          );
          if (active.current) setPreview(result);
          setMessage('정산 미리보기를 다시 확인해주세요.');
        } catch (previewError) {
          if (active.current) handleError(previewError);
        }
      } else if (error instanceof SessionExpiredError) {
        return;
      } else if (
        !apiError ||
        apiError.status === null ||
        apiError.code === 'SETTLEMENT_PREPARATION_INVALID'
      ) {
        setConfirmationUncertain(true);
        await reconcileConfirmation();
      } else if (
        apiError.status === 400 ||
        apiError.status === 403 ||
        apiError.status === 404
      )
        handleError(error);
      else setMessage('정산을 확정하지 못했어요. 다시 시도해주세요.');
    } finally {
      actionInFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <FlowContext.Provider
      value={{
        trip,
        preparation,
        initialMethod,
        totals,
        preview,
        isBusy,
        isLoadError,
        message,
        clearMessage: () => setMessage(null),
        retry: () => {
          setLoadError(false);
          void loadTotals();
        },
        loadPreview,
        showPreview,
        confirm,
        checkConfirmation,
        isConfirmationUncertain,
        onMethodMount,
        release,
      }}
    >
      {children}
    </FlowContext.Provider>
  );
}

export function SettlementMethodRouteScreen() {
  const flow = useSettlementFlow();
  const {
    onMethodMount,
    retry: handleRetry,
    loadPreview: handlePreview,
    showPreview: handlePreviewReady,
    clearMessage: handleDismiss,
  } = flow;
  useEffect(() => onMethodMount(), [onMethodMount]);
  return (
    <>
      <Stack.Screen options={{ gestureEnabled: !flow.isBusy }} />
      <SettlementMethodScreen
        initialMethod={flow.initialMethod}
        totals={flow.totals}
        busy={flow.isBusy}
        isLoadError={flow.isLoadError}
        onRetry={handleRetry}
        onBack={() => router.back()}
        onPreview={handlePreview}
        onPreviewReady={handlePreviewReady}
      />
      {flow.message ? (
        <Toast message={flow.message} onDismiss={handleDismiss} />
      ) : null}
    </>
  );
}

export function SettlementPreviewRouteScreen() {
  const flow = useSettlementFlow();
  const handleDismiss = flow.clearMessage;
  const currentMemberId = useCurrentMemberId(flow.trip);
  const [isDialogVisible, setDialogVisible] = useState(false);
  if (!flow.preview) return null;
  return (
    <>
      <Stack.Screen
        options={{
          gestureEnabled: !flow.isBusy && !flow.isConfirmationUncertain,
        }}
      />
      <SettlementPreviewScreen
        preview={flow.preview}
        trip={flow.trip}
        currentMemberId={currentMemberId}
        isConfirming={flow.isBusy}
        isResultUncertain={flow.isConfirmationUncertain}
        onBack={() => router.back()}
        onConfirm={() => {
          if (flow.isConfirmationUncertain) void flow.checkConfirmation();
          else setDialogVisible(true);
        }}
      />
      <ConfirmDialog
        visible={isDialogVisible}
        title="이대로 정산할까요?"
        description="이제 개인별 정산서가 발행됩니다"
        cancelLabel="취소"
        confirmLabel="정산하기"
        cancelVariant="blue"
        confirmVariant="primary"
        isConfirming={flow.isBusy}
        onCancel={() => setDialogVisible(false)}
        onConfirm={() => {
          setDialogVisible(false);
          void flow.confirm();
        }}
      />
      {flow.message ? (
        <Toast message={flow.message} onDismiss={handleDismiss} />
      ) : null}
    </>
  );
}
