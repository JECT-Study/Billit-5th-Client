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
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { ExchangeRateSelectScreen } from '@/features/exchangeRate';
import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';
import {
  ExpenseExchangeRateField,
  PREVIOUS_REFERENCE_RATE_NOTICE,
} from '@/features/expense/shared/components/ExpenseExchangeRateField';
import { ExpenseInput } from '@/features/expense/shared/components/ExpenseFormFields';
import {
  ExpenseItemSection,
  ExpenseRemainderSection,
} from '@/features/expense/shared/components/ExpenseItemSection';
import { ExpensePaymentFields } from '@/features/expense/shared/components/ExpensePaymentFields';
import { getExpenseFormErrors } from '@/features/expense/shared/expenseFormErrors';
import { validateExpenseItems } from '@/features/expense/shared/expenseItemValidation';
import { useExpenseItems } from '@/features/expense/shared/hooks/useExpenseItems';
import { useExpenseParticipants } from '@/features/expense/shared/hooks/useExpenseParticipants';
import { ExpenseParticipantSheet } from '@/features/expense/creation/components/ExpenseParticipantSheet';
import {
  EXPENSE_NAME_MAX_LENGTH,
  hasMissingExpenseFields,
  validateExpense,
} from '@/features/expense/shared/expenseValidation';
import { useReferenceExchangeRate } from '@/features/expense/creation/hooks/useReferenceExchangeRate';
import { unformatMoneyInput } from '@/features/expense/shared/moneyInput';
import { formatExchangeRateBasis } from '@/features/expense/detail/expenseDetailDisplay';
import { getExpenseDetailNotice } from '@/features/expense/detail/expenseDetail';
import { useExpenseQuery } from '@/features/expense/detail/hooks/useExpenseQuery';
import { EDIT_LOCK_EXPIRED_MESSAGE } from '@/features/expense/edit/editLock';
import {
  getEditExchangeRate,
  shouldFetchEditReferenceRate,
} from '@/features/expense/edit/expenseEditExchangeRate';
import { toExpenseEditFormValues } from '@/features/expense/edit/expenseEditForm';
import { ExpenseEditSkeleton } from '@/features/expense/edit/components/ExpenseEditSkeleton';
import { useBlockLeavingWhileBusy } from '@/features/expense/edit/hooks/useBlockLeavingWhileBusy';
import { useEditLock } from '@/features/expense/edit/hooks/useEditLock';
import { useUpdateExpenseMutation } from '@/features/expense/edit/hooks/useUpdateExpenseMutation';
import { ExpenseEditReviewScreen } from '@/features/expense/edit/screens/ExpenseEditReviewScreen';
import type { EditLockSession } from '@/features/expense/edit/services/editLockSession';
import { makeExpenseUpdateRequest } from '@/features/expense/edit/services/expenseUpdateRequest';
import { isExpenseUpdateApplied } from '@/features/expense/edit/services/expenseUpdateSubmission';
import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import {
  CURRENCY_CODES,
  CURRENCY_OPTIONS,
  CURRENCY_SYMBOLS,
  type Currency,
} from '@/shared/currency';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { DatePicker, toDateString } from '@/shared/ui/DatePicker';
import { DropdownMenu } from '@/shared/ui/DropdownMenu';
import { TriangleDownFillIcon } from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import type { PopoverAnchor } from '@/shared/ui/popoverPosition';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

const TITLE = '지출 내역 수정하기';
const TRIP_DETAIL_ROUTE = 'trips/[tripId]/index';
const MISSING_FIELDS_MESSAGE = '필수 입력란을 채워주세요!';
const ITEM_INVALID_MESSAGE = '품목 정보와 금액을 확인해주세요.';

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
  const insets = useSafeAreaInsets();
  const [initial] = useState(() => toExpenseEditFormValues(expense));
  const {
    currentMemberId,
    participants,
    payerOptions,
    selectedParticipants,
    pendingParticipants,
    effectivePayerId: payerId,
    selectedPayer,
    pendingPayerId,
    isParticipantSheetOpen,
    isPayerSheetOpen,
    handleOpenParticipants,
    handleConfirmParticipants,
    handleToggleParticipant,
    handleToggleAllParticipants,
    handleCloseParticipants,
    handleOpenPayer,
    handleConfirmPayer,
    handleSelectPayer,
    handleClosePayer,
    participantName,
  } = useExpenseParticipants(trip, {
    participantIds: initial.participantIds,
    payerId: initial.payerId,
  });
  // 수정 중에는 분배 방식을 바꿀 수 없다.
  const isByItem = initial.splitType === 'BY_ITEM';
  const itemForm = useExpenseItems(participants, initial.items);
  const { items, itemParticipants } = itemForm;
  const effectiveParticipants = isByItem
    ? itemParticipants
    : selectedParticipants;
  const updateMutation = useUpdateExpenseMutation({
    tripId,
    expenseId,
    lockToken,
    lockSession,
  });
  const isSavingRef = useRef(false);
  const isSaving = useCallback(() => isSavingRef.current, []);
  const dateFieldRef = useRef<View>(null);
  const scrollRef = useRef<ScrollView>(null);
  const isRateFocused = useRef(false);
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      if (isRateFocused.current)
        scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => subscription.remove();
  }, []);
  const [dateAnchor, setDateAnchor] = useState<PopoverAnchor | null>(null);
  const [paidDate, setPaidDate] = useState(initial.paidDate);
  const [name, handleChangeName] = useState(initial.name);
  const [amount, handleChangeAmount] = useState(initial.amount);
  const [discount, handleChangeDiscount] = useState(initial.discount);
  const [payment, setPayment] = useState(initial.payment);
  const [currency, setCurrency] = useState<Currency>(initial.currency);
  const [isCurrencyMenuOpen, setIsCurrencyMenuOpen] = useState(false);
  const [manualRate, setManualRate] = useState<{
    context: string;
    value: string;
  } | null>(null);
  const [toastSequence, setToastSequence] = useState(0);
  const [toastMessage, setToastMessage] = useState('');
  const [reviewRequest, setReviewRequest] = useState<ExpenseRequest | null>(
    null,
  );
  const rateContext = `${currency}:${paidDate}`;
  const effectiveManualRate =
    manualRate?.context === rateContext ? manualRate.value : null;
  const isReferenceEnabled = shouldFetchEditReferenceRate({
    initial,
    currency,
    paidDate,
  });
  const referenceRate = useReferenceExchangeRate(
    currency,
    paidDate,
    isReferenceEnabled,
  );
  const { exchangeRate, shouldFetchReference, isRateAuto, rateOrigin } =
    getEditExchangeRate({
      initial,
      currency,
      paidDate,
      manualRate: effectiveManualRate,
      referenceRate: isReferenceEnabled ? referenceRate.data : undefined,
    });
  const isReferenceFetching = shouldFetchReference && referenceRate.isFetching;

  // 1/N 지출에는 할인을 넣을 수 없다.
  const formDiscount = isByItem ? discount : '';
  const validation = validateExpense({
    tripId,
    tripStatus: trip.status,
    currency,
    name,
    amount,
    discount: formDiscount,
    exchangeRate,
    participants,
    participantIds: effectiveParticipants,
    payerId,
    originalPayerId: initial.payerId,
    isRateFetching: isReferenceFetching,
  });
  const { paidAmount, discountAmount, rate } = validation;
  const itemResult =
    isByItem && paidAmount !== null && discountAmount !== null
      ? validateExpenseItems(items, currency, paidAmount, discountAmount)
      : null;
  const isValid =
    validation.isValid && (!isByItem || Boolean(itemResult?.valid));
  const updateRequest = makeUpdateRequest();
  const isUnchanged =
    updateRequest !== null && isExpenseUpdateApplied(expense, updateRequest);
  const {
    amountError,
    discountError,
    rateError,
    amountMismatchError,
    difference,
  } = getExpenseFormErrors({
    currency,
    amount,
    discount: formDiscount,
    exchangeRate,
    validation,
    splitType: initial.splitType,
    items,
    itemResult,
  });
  const rateBasisLabel = formatExchangeRateBasis({
    currency,
    exchangeRateSource: isRateAuto ? 'AUTO' : 'MANUAL',
    exchangeRateProvider: rateOrigin?.provider ?? null,
    exchangeRateBaseDate: rateOrigin?.baseDate ?? null,
  });
  const rateNotice =
    isRateAuto && rateOrigin && rateOrigin.baseDate !== paidDate
      ? PREVIOUS_REFERENCE_RATE_NOTICE
      : undefined;

  function showToast(message: string) {
    setToastMessage(message);
    setToastSequence((current) => current + 1);
  }
  function handleDismissToast() {
    setToastSequence(0);
  }
  function handleChangeExchangeRate(value: string) {
    setManualRate({ context: rateContext, value: unformatMoneyInput(value) });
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
    setManualRate({ context: rateContext, value: record.rate });
    router.back();
  }
  function handleRateFocus() {
    isRateFocused.current = true;
    if (Keyboard.isVisible())
      scrollRef.current?.scrollToEnd({ animated: true });
  }
  function handleRateBlur() {
    isRateFocused.current = false;
  }
  function handleToggleCurrencyMenu() {
    setIsCurrencyMenuOpen((open) => !open);
  }
  function handleSelectCurrency(value: string) {
    if (CURRENCY_CODES.some((code) => code === value)) {
      setCurrency(value as Currency);
      setIsCurrencyMenuOpen(false);
    }
  }
  function handleOpenDatePicker() {
    dateFieldRef.current?.measureInWindow((_x, y, _width, height) => {
      setDateAnchor({ top: y, bottom: y + height });
    });
  }
  function handleSelectDate(date: string) {
    if (date > toDateString(new Date())) return;
    setPaidDate(date);
    setDateAnchor(null);
  }
  function handleCloseDatePicker() {
    setDateAnchor(null);
  }
  function handlePressBack() {
    onLeave();
  }

  function handleNext() {
    if (
      !isValid &&
      hasMissingExpenseFields({
        name,
        amount,
        currency,
        exchangeRate,
        payerId,
        participantIds: effectiveParticipants,
      })
    ) {
      showToast(MISSING_FIELDS_MESSAGE);
    } else if (itemResult && !itemResult.valid) {
      showToast(ITEM_INVALID_MESSAGE);
    }
    if (!updateRequest || isUnchanged) return;
    setReviewRequest(updateRequest);
    router.push({
      pathname: '/trips/[tripId]/expenses/[expenseId]/edit/review',
      params: { tripId, expenseId },
    });
  }

  function makeUpdateRequest() {
    if (
      !isValid ||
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
      payment,
      payerId,
      paidAmount,
      discountAmount,
      rate,
      rateOrigin,
    };
    if (!isByItem)
      return makeExpenseUpdateRequest({
        ...common,
        splitType: 'EQUAL',
        participantIds: selectedParticipants,
      });
    if (!itemResult) return null;
    return makeExpenseUpdateRequest({
      ...common,
      splitType: 'BY_ITEM',
      itemResult,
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
    let result;
    try {
      result = await updateMutation.save(reviewRequest);
    } finally {
      isSavingRef.current = false;
    }
    if (result?.status === 'saved') onFinish();
    if (result?.status === 'rejected') onExit(result.message);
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
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <NavigationHeader title={TITLE} onPressBack={handlePressBack} />
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 12,
            paddingBottom: insets.bottom + 24,
            flexGrow: 1,
          }}
        >
          <View className="gap-24">
            <ExpenseInput
              label="지출명"
              placeholder="지출 항목명을 입력해주세요"
              value={name}
              onChangeText={handleChangeName}
              maxLength={EXPENSE_NAME_MAX_LENGTH}
            />
            <View style={{ zIndex: 1 }}>
              <ExpenseInput
                label="총 금액"
                placeholder="최종 결제금액을 입력해주세요"
                value={amount}
                onChangeText={handleChangeAmount}
                numeric
                errorMessage={amountError || amountMismatchError}
                showErrorIcon={Boolean(amountMismatchError && !amountError)}
                prefix={CURRENCY_SYMBOLS[currency]}
                suffix={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="결제 통화 선택"
                    accessibilityState={{ expanded: isCurrencyMenuOpen }}
                    onPress={handleToggleCurrencyMenu}
                    className="rounded-24 h-28 flex-row items-center bg-sky-50 pl-12 pr-8"
                  >
                    <Text className="text-label-1 font-medium text-white">
                      {CURRENCY_OPTIONS.find(
                        (option) => option.value === currency,
                      )?.label ?? currency}
                    </Text>
                    <TriangleDownFillIcon color={COLORS.white} />
                  </Pressable>
                }
              />
              {isCurrencyMenuOpen ? (
                <View
                  className="top-30 absolute right-0 w-[148px]"
                  style={{ zIndex: 2 }}
                >
                  <DropdownMenu
                    options={CURRENCY_OPTIONS}
                    selectedValue={currency}
                    onSelect={handleSelectCurrency}
                  />
                </View>
              ) : null}
            </View>
            {isByItem ? (
              <>
                <ExpenseItemSection
                  itemForm={itemForm}
                  participants={participants}
                  currency={currency}
                  getName={participantName}
                  scrollRef={scrollRef}
                />
                <ExpenseInput
                  label="전체 할인 금액 (선택)"
                  placeholder="쿠폰 등 전체 할인금액을 입력해주세요"
                  value={discount}
                  onChangeText={handleChangeDiscount}
                  numeric
                  errorMessage={discountError}
                  prefix={CURRENCY_SYMBOLS[currency]}
                />
                <ExpenseRemainderSection
                  itemForm={itemForm}
                  validation={itemResult}
                  difference={difference}
                />
                <View
                  className="bg-gray-3 h-6"
                  style={{ marginHorizontal: -24 }}
                />
              </>
            ) : null}
            <ExpensePaymentFields
              payment={payment}
              setPayment={setPayment}
              splitType={initial.splitType}
              participants={participants}
              selectedParticipants={selectedParticipants}
              selectedPayer={selectedPayer}
              participantName={participantName}
              onOpenParticipants={handleOpenParticipants}
              onOpenPayer={handleOpenPayer}
              dateFieldRef={dateFieldRef}
              onOpenDatePicker={handleOpenDatePicker}
              paidDate={paidDate}
            />
            <ExpenseExchangeRateField
              currency={currency}
              tripId={tripId}
              exchangeRate={exchangeRate}
              referenceRate={null}
              isFetching={isReferenceFetching}
              isError={shouldFetchReference && referenceRate.isError}
              onChangeExchangeRate={handleChangeExchangeRate}
              onPressMyRate={handleOpenRateSelect}
              onFocusExchangeRate={handleRateFocus}
              onBlurExchangeRate={handleRateBlur}
              rateError={rateError}
              basisLabel={rateBasisLabel}
              notice={rateNotice}
            />
          </View>
          <View className="min-h-30 flex-1" />
          <Button
            label="수정하기"
            variant={isValid ? 'primary' : 'secondary'}
            isDisabled={isUnchanged}
            onPress={handleNext}
          />
        </ScrollView>
      </KeyboardAvoidingView>
      {dateAnchor ? (
        <DatePicker
          value={paidDate}
          maximumDate={toDateString(new Date())}
          anchor={dateAnchor}
          onSelect={handleSelectDate}
          onClose={handleCloseDatePicker}
        />
      ) : null}
      <ExpenseParticipantSheet
        visible={isParticipantSheetOpen}
        mode="participants"
        participants={participants}
        selectedIds={pendingParticipants}
        getName={participantName}
        onSelect={handleToggleParticipant}
        onToggleAll={handleToggleAllParticipants}
        onClose={handleCloseParticipants}
        onConfirm={handleConfirmParticipants}
      />
      <ExpenseParticipantSheet
        visible={itemForm.isItemSheetOpen}
        mode="participants"
        participants={participants}
        selectedIds={itemForm.pendingItemParticipants}
        getName={participantName}
        onSelect={itemForm.handleToggleItemParticipant}
        onToggleAll={itemForm.handleToggleAllItemParticipants}
        onClose={itemForm.handleCloseItemParticipants}
        onConfirm={itemForm.handleConfirmItemParticipants}
      />
      <ExpenseParticipantSheet
        visible={isPayerSheetOpen}
        mode="payer"
        participants={payerOptions}
        selectedIds={pendingPayerId ? [pendingPayerId] : []}
        getName={participantName}
        onSelect={handleSelectPayer}
        onClose={handleClosePayer}
        onConfirm={handleConfirmPayer}
      />
      {toastSequence > 0 ? (
        <Toast
          key={toastSequence}
          message={toastMessage}
          onDismiss={handleDismissToast}
        />
      ) : null}
    </SafeAreaView>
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
