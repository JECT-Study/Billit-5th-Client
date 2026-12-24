import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useNavigation, usePathname } from 'expo-router';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { expenseKeys } from '@/features/expense/expenseKeys';
import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import { SettlementExpenseListSkeleton } from '@/features/settlement/components/SettlementExpenseListSkeleton';
import { SettlementPreparationFlowProvider } from '@/features/settlement/flow/SettlementPreparationFlow';
import {
  getPreparation,
  getSettlementDetail,
} from '@/features/settlement/services/settlementApi';
import {
  clearSavedPreparation,
  getSavedPreparation,
  savePreparation,
} from '@/features/settlement/services/settlementPreparationStorage';
import type {
  Preparation,
  SettlementMethod,
} from '@/features/settlement/settlementSchema';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import { canStartSettlement } from '@/features/trip/tripPermission';
import { parseApiError } from '@/lib/apiError';
import { reportError } from '@/lib/sentry';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';

type Starter = {
  setPreparation: (preparation: Preparation, startedAt?: number) => void;
  visiblePreparationId: string | null;
  initialExpenseIds: string[];
  message: string | null;
  clearMessage: () => void;
  setStarting: (starting: boolean) => void;
};
const StarterContext = createContext<Starter | null>(null);
export function useSettlementStarter() {
  const value = useContext(StarterContext);
  if (!value) throw new Error('정산 시작 컨텍스트가 없습니다.');
  return value;
}
export function SettlementFlowLayout({ tripId }: { tripId?: string }) {
  const tripQuery = useTripQuery(tripId);
  const queryClient = useQueryClient();
  const [preparation, setPreparation] = useState<Preparation | null>(null);
  const [preparationStartedAt, setPreparationStartedAt] = useState<
    number | null
  >(null);
  const [visiblePreparationId, setVisiblePreparationId] = useState<
    string | null
  >(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isStarting, setStarting] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<
    'checking' | 'ready' | 'error' | 'forbidden'
  >('checking');
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const shouldResume = useRef(false);
  const [initialExpenseIds, setInitialExpenseIds] = useState<string[]>([]);
  const [initialMethod, setInitialMethod] = useState<SettlementMethod | null>(
    null,
  );
  const [isRestoredPreparation, setRestoredPreparation] = useState(false);
  const navigation = useNavigation();
  const pathname = usePathname();
  useEffect(() => {
    navigation.setOptions({
      gestureEnabled: /\/settlements\/new\/?$/.test(pathname) && !isStarting,
    });
  }, [navigation, pathname, isStarting]);
  const trip = tripQuery.data;
  const currentTripId = trip?.tripId;
  const canRestore = Boolean(trip && canStartSettlement(trip));
  useEffect(() => {
    if (!currentTripId || !canRestore) return;
    const tripId = currentTripId;
    let isCurrent = true;
    async function restore() {
      setRestoreStatus('checking');
      try {
        const saved = await getSavedPreparation(tripId);
        if (!saved) {
          if (isCurrent) setRestoreStatus('ready');
          return;
        }
        try {
          const view = await getPreparation(tripId, saved);
          if (!isCurrent) return;
          const restored = {
            ...saved,
            expenseIds: view.expenseIds,
            expiresAt: view.expiresAt,
          };
          // 이전 저장값의 형식만 줄이는 작업이므로 실패해도 복원은 계속한다.
          await savePreparation(tripId, restored).catch(() => undefined);
          if (!isCurrent) return;
          setPreparation(restored);
          setPreparationStartedAt(saved.startedAt ?? null);
          setRestoredPreparation(true);
          setVisiblePreparationId(restored.settlementId);
          setInitialExpenseIds(view.expenseIds);
          setInitialMethod(view.settlementMethod);
          shouldResume.current = true;
          setRestoreStatus('ready');
        } catch (error) {
          reportError(error);
          if (!isCurrent) return;
          const status = parseApiError(error)?.status;
          if (status === 400 || status === 404 || status === 409) {
            // 확정 응답을 받기 전에 앱이 꺼졌을 수 있으므로 발행 여부를 확인한다.
            const isPublished =
              status !== 400 &&
              (await getSettlementDetail(tripId, saved.settlementId)
                .then((detail) => detail.status !== 'CANCELED')
                .catch((detailError: unknown) => {
                  reportError(detailError);
                  return false;
                }));
            await clearSavedPreparation(tripId, saved.settlementId).catch(
              () => undefined,
            );
            if (!isCurrent) return;
            if (isPublished) {
              setMessage('이미 발행된 정산이에요.');
              void queryClient.invalidateQueries({
                queryKey: expenseKeys.trip(tripId),
              });
            }
            setRestoreStatus('ready');
          } else setRestoreStatus(status === 403 ? 'forbidden' : 'error');
        }
      } catch (error) {
        reportError(error);
        if (isCurrent) setRestoreStatus('error');
      }
    }
    void restore();
    return () => {
      isCurrent = false;
    };
  }, [currentTripId, canRestore, restoreAttempt, queryClient]);
  // 여행 정보와 진행 중인 정산을 확인하는 동안은 정산 대상 선택 화면 자리를 그려 둔다.
  const isPreparing =
    (Boolean(tripId) && tripQuery.isPending) ||
    (trip !== undefined &&
      canStartSettlement(trip) &&
      restoreStatus === 'checking');
  const isSkeletonVisible = useSkeletonVisible(isPreparing);
  useEffect(() => {
    if (!shouldResume.current || restoreStatus !== 'ready' || !currentTripId)
      return;
    // 스켈레톤을 유지하는 동안에는 하위 Stack이 없으므로 화면을 넘기지 않는다.
    if (isSkeletonVisible) return;
    if (!/\/settlements\/new\/?$/.test(pathname)) return;
    shouldResume.current = false;
    router.push({
      pathname: '/trips/[tripId]/settlements/new/method',
      params: { tripId: currentTripId },
    });
  }, [restoreStatus, pathname, currentTripId, isSkeletonVisible]);
  if (isPreparing || isSkeletonVisible) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        className="bg-surface-default flex-1"
      >
        <NavigationHeader title="정산하기" onPressBack={() => router.back()} />
        {isSkeletonVisible ? <SettlementExpenseListSkeleton /> : null}
      </SafeAreaView>
    );
  }
  if (!trip || !canStartSettlement(trip)) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        className="bg-surface-default flex-1"
      >
        <NavigationHeader title="정산하기" onPressBack={() => router.back()} />
        <View className="flex-1 items-center justify-center gap-12">
          <Text>
            {trip && !canStartSettlement(trip)
              ? '정산을 시작할 권한이 없어요.'
              : '여행 정보를 확인할 수 없어요.'}
          </Text>
          <Button
            label="다시 시도"
            variant="inline"
            onPress={() => void tripQuery.refetch()}
          />
        </View>
      </SafeAreaView>
    );
  }
  if (restoreStatus !== 'ready') {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        className="bg-surface-default flex-1"
      >
        <NavigationHeader title="정산하기" onPressBack={() => router.back()} />
        <View className="flex-1 items-center justify-center gap-12 px-24">
          <Text>
            {restoreStatus === 'forbidden'
              ? '정산을 진행할 권한이 없어요.'
              : '진행 중인 정산을 확인하지 못했어요.'}
          </Text>
          {restoreStatus === 'error' ? (
            <Button
              label="다시 시도"
              variant="inline"
              onPress={() => setRestoreAttempt((value) => value + 1)}
            />
          ) : null}
        </View>
      </SafeAreaView>
    );
  }
  return (
    <StarterContext.Provider
      value={{
        setPreparation: (nextPreparation, startedAt) => {
          setRestoredPreparation(false);
          setPreparation(nextPreparation);
          setPreparationStartedAt(startedAt ?? null);
          setVisiblePreparationId(nextPreparation.settlementId);
        },
        visiblePreparationId,
        initialExpenseIds,
        message,
        clearMessage: () => setMessage(null),
        setStarting,
      }}
    >
      <SettlementPreparationFlowProvider
        trip={trip}
        preparation={preparation}
        startedAt={preparationStartedAt}
        isRestoredPreparation={isRestoredPreparation}
        initialMethod={initialMethod}
        onExit={(nextMessage, wasCanceled) => {
          const previousPreparationId = preparation?.settlementId;
          if (preparation)
            void clearSavedPreparation(
              trip.tripId,
              preparation.settlementId,
            ).catch(() => undefined);
          setPreparation(null);
          setPreparationStartedAt(null);
          setRestoredPreparation(false);
          if (!wasCanceled) setVisiblePreparationId(null);
          setMessage(nextMessage ?? null);
          void queryClient
            .invalidateQueries({ queryKey: expenseKeys.trip(trip.tripId) })
            .then(() => {
              if (!wasCanceled || !previousPreparationId) return;
              const latest = queryClient.getQueryData<ExpenseSummary[]>(
                expenseKeys.dates(trip.tripId),
              );
              if (
                latest &&
                !latest.some(
                  (expense) => expense.settlementId === previousPreparationId,
                )
              )
                setVisiblePreparationId((current) =>
                  current === previousPreparationId ? null : current,
                );
            })
            .catch(() => undefined);
        }}
        onConfirmed={() => {
          setVisiblePreparationId(null);
          if (preparation)
            void clearSavedPreparation(
              trip.tripId,
              preparation.settlementId,
            ).catch(() => undefined);
          void queryClient.invalidateQueries({
            queryKey: expenseKeys.trip(trip.tripId),
          });
        }}
      >
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="method" />
          <Stack.Screen name="preview" />
          <Stack.Screen name="complete" options={{ gestureEnabled: false }} />
        </Stack>
      </SettlementPreparationFlowProvider>
    </StarterContext.Provider>
  );
}
