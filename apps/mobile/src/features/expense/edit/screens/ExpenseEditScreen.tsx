import { router, useNavigation } from 'expo-router';
import {
  StackActions,
  type NavigationProp,
  type ParamListBase,
} from 'expo-router/react-navigation';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExchangeRateSelectScreen } from '@/features/exchangeRate';
import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';
import { getExpenseDetailNotice } from '@/features/expense/detail/expenseDetail';
import { useExpenseQuery } from '@/features/expense/detail/hooks/useExpenseQuery';
import { ExpenseEditSkeleton } from '@/features/expense/edit/components/ExpenseEditSkeleton';
import { EDIT_LOCK_EXPIRED_MESSAGE } from '@/features/expense/edit/editLock';
import { toExpenseEditFormValues } from '@/features/expense/edit/expenseEditForm';
import { useBlockLeavingWhileBusy } from '@/features/expense/shared/hooks/useBlockLeavingWhileBusy';
import { useEditExchangeRate } from '@/features/expense/edit/hooks/useEditExchangeRate';
import { useEditLock } from '@/features/expense/edit/hooks/useEditLock';
import { useUpdateExpenseMutation } from '@/features/expense/edit/hooks/useUpdateExpenseMutation';
import { ExpenseEditReviewScreen } from '@/features/expense/edit/screens/ExpenseEditReviewScreen';
import type { EditLockSession } from '@/features/expense/edit/services/editLockSession';
import { makeExpenseUpdateRequest } from '@/features/expense/edit/services/expenseUpdateRequest';
import { isExpenseUpdateApplied } from '@/features/expense/edit/services/expenseUpdateSubmission';
import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import { ExpenseForm } from '@/features/expense/shared/components/ExpenseForm';
import { getExpenseFormResult } from '@/features/expense/shared/expenseFormResult';
import { useExpenseFormFields } from '@/features/expense/shared/hooks/useExpenseFormFields';
import { useExpenseFormToast } from '@/features/expense/shared/hooks/useExpenseFormToast';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Toast } from '@/shared/ui/Toast';

const TITLE = '지출 내역 수정하기';
const TRIP_DETAIL_ROUTE = 'trips/[tripId]/index';

type ExpenseEditViews = {
  form: ReactNode;
  review: ReactNode;
  rateSelect: ReactNode;
  isBusy: boolean;
  isSaving: () => boolean;
};

// 스와이프로 폼과 미리보기를 오가도록 route를 나누고, 두 route가 같은 입력값과 잠금을 쓰도록 레이아웃에서 만들어 넘긴다.
const ExpenseEditViewsContext = createContext<ExpenseEditViews | null>(null);

export function ExpenseEditFormStepScreen() {
  return useContext(ExpenseEditViewsContext)?.form ?? null;
}

export function ExpenseEditRateSelectStepScreen() {
  return useContext(ExpenseEditViewsContext)?.rateSelect ?? null;
}

export function ExpenseEditReviewStepScreen() {
  const views = useContext(ExpenseEditViewsContext);
  useBlockLeavingWhileBusy(
    views?.isBusy ?? false,
    views?.isSaving ?? (() => false),
  );
  return views?.review ?? null;
}

function useFinishExpenseEdit(tripId: string) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  return useCallback(() => {
    const isTripDetailOpen = navigation
      .getState()
      ?.routes.some(
        (route) =>
          route.name === TRIP_DETAIL_ROUTE &&
          (route.params as { tripId?: string } | undefined)?.tripId === tripId,
      );
    if (isTripDetailOpen)
      navigation.dispatch(
        StackActions.popTo(TRIP_DETAIL_ROUTE, { tripId, expenseEdited: '1' }),
      );
    else
      router.replace({
        pathname: '/trips/[tripId]',
        params: { tripId, expenseEdited: '1' },
      });
  }, [navigation, tripId]);
}

// router.back()은 미리보기만 닫으므로 레이아웃의 navigation으로 수정 흐름 전체를 닫는다.
function useLeaveExpenseEdit(tripId: string, expenseId: string) {
  const navigation = useNavigation();
  return useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else
      router.replace({
        pathname: '/trips/[tripId]/expenses/[expenseId]',
        params: { tripId, expenseId },
      });
  }, [navigation, tripId, expenseId]);
}

type ExpenseEditScreenProps = {
  tripId: string | undefined;
  expenseId: string | undefined;
  lockToken: string | undefined;
  children: ReactNode;
};

export function ExpenseEditScreen({
  tripId,
  expenseId,
  lockToken,
  children,
}: ExpenseEditScreenProps) {
  if (!tripId || !expenseId || !lockToken) {
    return (
      <ExpenseEditNotice
        message={EDIT_LOCK_EXPIRED_MESSAGE}
        onDismiss={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/trips');
        }}
      />
    );
  }
  return (
    <ExpenseEditSession
      tripId={tripId}
      expenseId={expenseId}
      lockToken={lockToken}
    >
      {children}
    </ExpenseEditSession>
  );
}

type ExpenseEditNoticeProps = { message: string; onDismiss: () => void };

function ExpenseEditNotice({ message, onDismiss }: ExpenseEditNoticeProps) {
  function handleDismiss() {
    onDismiss();
  }
  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader title={TITLE} onPressBack={handleDismiss} />
      <Toast message={message} onDismiss={handleDismiss} />
    </SafeAreaView>
  );
}

type ExpenseEditSessionProps = {
  tripId: string;
  expenseId: string;
  lockToken: string;
  children: ReactNode;
};

// 잠금은 폼과 미리보기를 오가는 동안 계속 유지되므로 두 화면보다 위에서 관리한다.
function ExpenseEditSession({
  tripId,
  expenseId,
  lockToken,
  children,
}: ExpenseEditSessionProps) {
  const handleLeave = useLeaveExpenseEdit(tripId, expenseId);
  const handleFinish = useFinishExpenseEdit(tripId);
  const [exitMessage, setExitMessage] = useState('');
  const handleLockInvalid = useCallback(() => {
    setExitMessage(EDIT_LOCK_EXPIRED_MESSAGE);
  }, []);
  const lockSession = useEditLock({
    tripId,
    expenseId,
    lockToken,
    onInvalid: handleLockInvalid,
  });
  const expenseQuery = useExpenseQuery(tripId, expenseId);
  const tripQuery = useTripQuery(tripId);
  // 상세 화면에서 받아 둔 값으로 폼을 채우면, 잠금을 받기 전에 다른 참여자가 고친 내용을 저장할 때 덮어쓰므로
  // 잠금을 받은 뒤 다시 조회한 값으로 폼을 채운다.
  const expense = expenseQuery.isFetchedAfterMount
    ? expenseQuery.data
    : undefined;
  const trip = tripQuery.data;
  const loadNotice = getExpenseDetailNotice({
    tripId,
    expenseId,
    expenseError: expenseQuery.isError ? expenseQuery.error : null,
    tripError: tripQuery.isError ? tripQuery.error : null,
  });

  const message = exitMessage || loadNotice?.message;
  const isSkeletonVisible = useSkeletonVisible(!message && !(expense && trip));

  function handleExit(message: string) {
    setExitMessage(message);
  }

  function handleDismissExit() {
    handleLeave();
  }

  if (message) {
    return (
      <ExpenseEditNotice message={message} onDismiss={handleDismissExit} />
    );
  }
  if (!expense || !trip || isSkeletonVisible) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right', 'bottom']}
        className="bg-surface-default flex-1"
      >
        <NavigationHeader title={TITLE} onPressBack={handleDismissExit} />
        {isSkeletonVisible ? <ExpenseEditSkeleton /> : null}
      </SafeAreaView>
    );
  }
  return (
    <ExpenseEditContent
      tripId={tripId}
      expenseId={expenseId}
      lockToken={lockToken}
      lockSession={lockSession}
      expense={expense}
      trip={trip}
      onExit={handleExit}
      onLeave={handleLeave}
      onFinish={handleFinish}
    >
      {children}
    </ExpenseEditContent>
  );
}

type ExpenseEditContentProps = {
  tripId: string;
  expenseId: string;
  lockToken: string;
  lockSession: EditLockSession;
  expense: ExpenseDetail;
  trip: TripDetail;
  onExit: (message: string) => void;
  onLeave: () => void;
  onFinish: () => void;
  children: ReactNode;
};

function ExpenseEditContent({
  tripId,
  expenseId,
  lockToken,
  lockSession,
  expense,
  trip,
  onExit,
  onLeave,
  onFinish,
  children,
}: ExpenseEditContentProps) {
  const [initial] = useState(() => toExpenseEditFormValues(expense));
  const fields = useExpenseFormFields(trip, initial);
  const { participantForm, itemForm, splitType, name, paidDate } = fields;
  const { currentMemberId, effectivePayerId: payerId } = participantForm;
  // 수정할 때는 저장된 통화로 시작하므로 비어 있지 않다.
  const currency = fields.currency ?? initial.currency;
  const toast = useExpenseFormToast();
  const updateMutation = useUpdateExpenseMutation({
    tripId,
    expenseId,
    lockToken,
    lockSession,
  });
  const isSavingRef = useRef(false);
  const isSaving = useCallback(() => isSavingRef.current, []);
  const [reviewRequest, setReviewRequest] = useState<ExpenseRequest | null>(
    null,
  );
  const { selectPersonalRate, isRateFetching, rateOrigin, ...rateField } =
    useEditExchangeRate({ initial, currency, paidDate, payerId });
  const result = getExpenseFormResult({
    tripId,
    tripStatus: trip.status,
    splitType,
    currency,
    name,
    amount: fields.amount,
    discount: fields.discount,
    exchangeRate: rateField.exchangeRate,
    isRateFetching,
    participants: participantForm.participants,
    selectedParticipants: participantForm.selectedParticipants,
    items: itemForm.items,
    itemParticipants: itemForm.itemParticipants,
    payerId,
    originalPayerId: initial.payerId,
  });
  const updateRequest = makeUpdateRequest();
  const isUnchanged =
    updateRequest !== null && isExpenseUpdateApplied(expense, updateRequest);

  function makeUpdateRequest() {
    const { paidAmount, discountAmount, rate } = result.validation;
    if (
      !result.isValid ||
      !payerId ||
      paidAmount === null ||
      discountAmount === null ||
      rate === null
    )
      return null;
    const common = {
      name,
      currency,
      paidDate,
      payment: fields.payment,
      payerId,
      paidAmount,
      discountAmount,
      rate,
      rateOrigin,
    };
    if (splitType === 'EQUAL')
      return makeExpenseUpdateRequest({
        ...common,
        splitType: 'EQUAL',
        participantIds: participantForm.selectedParticipants,
      });
    if (!result.itemResult) return null;
    return makeExpenseUpdateRequest({
      ...common,
      splitType: 'BY_ITEM',
      itemResult: result.itemResult,
    });
  }

  function handleOpenRateSelect() {
    router.push({
      pathname: '/trips/[tripId]/expenses/[expenseId]/edit/rate-select',
      params: { tripId, expenseId },
    });
  }
  function handleCloseRateSelect() {
    router.back();
  }
  function handleSelectPersonalRate(record: PersonalRate) {
    selectPersonalRate(record);
    router.back();
  }
  function handlePressBack() {
    onLeave();
  }

  function handleNext() {
    if (!updateRequest || isUnchanged) return;
    setReviewRequest(updateRequest);
    router.push({
      pathname: '/trips/[tripId]/expenses/[expenseId]/edit/review',
      params: { tripId, expenseId },
    });
  }

  const handleReviewBack = useCallback(() => {
    router.back();
  }, []);
  function handleReviewClose() {
    onLeave();
  }
  async function handleSave() {
    if (!reviewRequest) return;
    isSavingRef.current = true;
    let saveResult;
    try {
      saveResult = await updateMutation.save(reviewRequest);
    } finally {
      isSavingRef.current = false;
    }
    if (saveResult?.status === 'saved') onFinish();
    if (saveResult?.status === 'rejected') onExit(saveResult.message);
  }

  const review = reviewRequest ? (
    <ExpenseEditReviewScreen
      request={reviewRequest}
      participants={trip.participants}
      currentMemberId={currentMemberId}
      isBusy={updateMutation.isBusy}
      error={updateMutation.error}
      onSave={() => void handleSave()}
      onBack={handleReviewBack}
      onClose={handleReviewClose}
    />
  ) : null;

  const rateSelect =
    currency !== 'KRW' ? (
      <ExchangeRateSelectScreen
        tripId={tripId}
        currency={currency}
        onBack={handleCloseRateSelect}
        onSelect={handleSelectPersonalRate}
      />
    ) : null;

  const form = (
    <ExpenseForm
      title={TITLE}
      tripId={tripId}
      fields={fields}
      result={result}
      rateField={rateField}
      isRateFetching={isRateFetching}
      toast={toast}
      submitLabel="수정하기"
      isSplitTypeLocked
      isSubmitDisabled={isUnchanged}
      onPressBack={handlePressBack}
      onPressMyRate={handleOpenRateSelect}
      onSubmit={handleNext}
    />
  );

  return (
    <ExpenseEditViewsContext.Provider
      value={{
        form,
        review,
        rateSelect,
        isBusy: updateMutation.isBusy,
        isSaving,
      }}
    >
      {children}
    </ExpenseEditViewsContext.Provider>
  );
}
