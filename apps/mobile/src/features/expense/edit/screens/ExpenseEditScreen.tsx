import { router, useNavigation } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  ExpenseInput,
  ExpenseSelectionRow,
} from '@/features/expense/shared/components/ExpenseFormFields';
import { ExpenseParticipantSheet } from '@/features/expense/creation/components/ExpenseParticipantSheet';
import {
  EXPENSE_NAME_MAX_LENGTH,
  hasMissingExpenseFields,
  validateExpense,
} from '@/features/expense/shared/expenseValidation';
import { useReferenceExchangeRate } from '@/features/expense/creation/hooks/useReferenceExchangeRate';
import {
  formatMoneyInput,
  unformatMoneyInput,
} from '@/features/expense/shared/moneyInput';
import { formatExchangeRateBasis } from '@/features/expense/detail/expenseDetailDisplay';
import { getExpenseDetailNotice } from '@/features/expense/detail/expenseDetail';
import { useExpenseQuery } from '@/features/expense/detail/hooks/useExpenseQuery';
import { EDIT_LOCK_EXPIRED_MESSAGE } from '@/features/expense/edit/editLock';
import {
  getEditExchangeRate,
  shouldFetchEditReferenceRate,
} from '@/features/expense/edit/expenseEditExchangeRate';
import {
  PAYMENT_METHOD_OPTIONS,
  toExpenseEditFormValues,
} from '@/features/expense/edit/expenseEditForm';
import { useBlockLeavingWhileBusy } from '@/features/expense/edit/hooks/useBlockLeavingWhileBusy';
import { useEditLock } from '@/features/expense/edit/hooks/useEditLock';
import { useExpenseEditParticipants } from '@/features/expense/edit/hooks/useExpenseEditParticipants';
import { useUpdateExpenseMutation } from '@/features/expense/edit/hooks/useUpdateExpenseMutation';
import { ExpenseEditReviewScreen } from '@/features/expense/edit/screens/ExpenseEditReviewScreen';
import type { EditLockSession } from '@/features/expense/edit/services/editLockSession';
import { makeExpenseUpdateRequest } from '@/features/expense/edit/services/expenseUpdateRequest';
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
import { Button } from '@/shared/ui/Button';
import { CurrencyFlag } from '@/shared/ui/CurrencyFlag';
import { DatePicker, toDateString } from '@/shared/ui/DatePicker';
import { DropdownMenu } from '@/shared/ui/DropdownMenu';
import { CalendarIcon, CaretDownSmIcon } from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import type { PopoverAnchor } from '@/shared/ui/popoverPosition';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

const TITLE = '지출 내역 수정하기';
const MISSING_FIELDS_MESSAGE = '필수 입력란을 채워주세요!';

type ExpenseEditViews = {
  form: ReactNode;
  review: ReactNode;
  isBusy: boolean;
  isSaving: () => boolean;
};

// 스와이프로 폼과 미리보기를 오가도록 route를 나누고, 두 route가 같은 입력값과 잠금을 쓰도록 레이아웃에서 만들어 넘긴다.
const ExpenseEditViewsContext = createContext<ExpenseEditViews | null>(null);

export function ExpenseEditFormStepScreen() {
  return useContext(ExpenseEditViewsContext)?.form ?? null;
}

export function ExpenseEditReviewStepScreen() {
  const views = useContext(ExpenseEditViewsContext);
  useBlockLeavingWhileBusy(
    views?.isBusy ?? false,
    views?.isSaving ?? (() => false),
  );
  return views?.review ?? null;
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
  expiresAt: string | undefined;
  children: ReactNode;
};

export function ExpenseEditScreen({
  tripId,
  expenseId,
  lockToken,
  expiresAt,
  children,
}: ExpenseEditScreenProps) {
  if (!tripId || !expenseId || !lockToken || !expiresAt) {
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
      expiresAt={expiresAt}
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
  expiresAt: string;
  children: ReactNode;
};

// 잠금은 폼과 미리보기를 오가는 동안 계속 유지되므로 두 화면보다 위에서 관리한다.
function ExpenseEditSession({
  tripId,
  expenseId,
  lockToken,
  expiresAt,
  children,
}: ExpenseEditSessionProps) {
  const handleLeave = useLeaveExpenseEdit(tripId, expenseId);
  const [exitMessage, setExitMessage] = useState('');
  const handleLockInvalid = useCallback(() => {
    setExitMessage(EDIT_LOCK_EXPIRED_MESSAGE);
  }, []);
  const lockSession = useEditLock({
    tripId,
    expenseId,
    lockToken,
    expiresAt,
    onInvalid: handleLockInvalid,
  });
  const expenseQuery = useExpenseQuery(tripId, expenseId);
  const tripQuery = useTripQuery(tripId);
  const expense = expenseQuery.data;
  const trip = tripQuery.data;
  const loadNotice = getExpenseDetailNotice({
    tripId,
    expenseId,
    expenseError: expenseQuery.isError ? expenseQuery.error : null,
    tripError: tripQuery.isError ? tripQuery.error : null,
  });

  function handleExit(message: string) {
    setExitMessage(message);
  }

  function handleDismissExit() {
    handleLeave();
  }

  const message = exitMessage || loadNotice?.message;
  if (message) {
    return (
      <ExpenseEditNotice message={message} onDismiss={handleDismissExit} />
    );
  }
  if (!expense || !trip) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right', 'bottom']}
        className="bg-surface-default flex-1"
      >
        <NavigationHeader title={TITLE} onPressBack={handleDismissExit} />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={COLORS['action-primary-background']} />
        </View>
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
  children: ReactNode;
};

// TODO(EXP-FORM): expense/shared 컴포넌트로 등록 폼과 공통화
function ExpenseEditContent({
  tripId,
  expenseId,
  lockToken,
  lockSession,
  expense,
  trip,
  onExit,
  onLeave,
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
    payerId,
    selectedPayer,
    pendingPayerId,
    isParticipantSheetOpen,
    isPayerSheetOpen,
    handleOpenParticipants,
    handleConfirmParticipants,
    handleToggleParticipant,
    handleCloseParticipants,
    handleOpenPayer,
    handleConfirmPayer,
    handleSelectPayer,
    handleClosePayer,
    participantName,
  } = useExpenseEditParticipants(trip, initial.participantIds, initial.payerId);
  const updateMutation = useUpdateExpenseMutation({
    tripId,
    expenseId,
    lockToken,
    lockSession,
  });
  const isSavingRef = useRef(false);
  const isSaving = useCallback(() => isSavingRef.current, []);
  const dateFieldRef = useRef<View>(null);
  const [dateAnchor, setDateAnchor] = useState<PopoverAnchor | null>(null);
  const [paidDate, setPaidDate] = useState(initial.paidDate);
  const [name, handleChangeName] = useState(initial.name);
  const [amount, handleChangeAmount] = useState(initial.amount);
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

  const { paidAmount, discountAmount, rate, isValid, isKrwAmountExceeded } =
    validateExpense({
      tripId,
      tripStatus: trip.status,
      currency,
      name,
      amount,
      // 이 화면은 1/N 지출만 수정하고, 1/N 지출에는 할인을 넣을 수 없다.
      discount: '',
      exchangeRate,
      participants,
      participantIds: selectedParticipants,
      payerId,
      originalPayerId: initial.payerId,
      isRateFetching: isReferenceFetching,
    });
  const amountFormatMessage =
    currency === 'KRW' || currency === 'JPY'
      ? '0 이상의 숫자로 입력해주세요. (정수 최대 10자리)'
      : '0 이상의 숫자로 입력해주세요. (정수 최대 10자리, 소수점 최대 2자리)';
  const amountError =
    amount && paidAmount === null ? amountFormatMessage : undefined;
  const rateError =
    exchangeRate && (rate === null || rate <= 0n)
      ? '0보다 큰 숫자로 입력해주세요. (정수 최대 10자리, 소수점 최대 2자리)'
      : isKrwAmountExceeded
        ? '원화 환산 금액은 정수 최대 10자리로 입력해주세요.'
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
        participantIds: selectedParticipants,
      })
    ) {
      showToast(MISSING_FIELDS_MESSAGE);
    }
    if (
      !isValid ||
      paidAmount === null ||
      discountAmount === null ||
      rate === null
    )
      return;
    const request = makeExpenseUpdateRequest({
      name,
      currency,
      paidDate,
      payment,
      payerId,
      paidAmount,
      discountAmount,
      rate,
      splitType: 'EQUAL',
      participantIds: selectedParticipants,
      rateOrigin,
    });
    setReviewRequest(request);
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
    let result;
    try {
      result = await updateMutation.save(reviewRequest);
    } finally {
      isSavingRef.current = false;
    }
    if (result?.status === 'saved') onLeave();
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

  const form = (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader title={TITLE} onPressBack={handlePressBack} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: insets.bottom + 24,
          flexGrow: 1,
        }}
      >
        <View className="mb-24 flex-row">
          <View className="border-gray-6 h-40 flex-1 items-center justify-center border-b">
            <Text className="text-label-1 text-strong font-medium">
              총지출 기록
            </Text>
          </View>
          <View
            accessibilityRole="tab"
            accessibilityState={{ disabled: true }}
            className="border-gray-2 h-40 flex-1 items-center justify-center border-b"
          >
            <Text className="text-label-1 text-secondary">품목별 기록</Text>
          </View>
        </View>
        <View className="gap-24">
          <ExpenseInput
            label="지출명"
            placeholder="예: 택시"
            value={name}
            onChangeText={handleChangeName}
            maxLength={EXPENSE_NAME_MAX_LENGTH}
          />
          <View style={{ zIndex: 1 }}>
            <ExpenseInput
              label="총 금액"
              placeholder="지출 금액을 입력해주세요"
              value={amount}
              onChangeText={handleChangeAmount}
              numeric
              errorMessage={amountError}
              prefix={CURRENCY_SYMBOLS[currency]}
              suffix={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="결제 통화 선택"
                  accessibilityState={{ expanded: isCurrencyMenuOpen }}
                  onPress={handleToggleCurrencyMenu}
                  className="rounded-24 h-28 flex-row items-center gap-4 bg-sky-50 px-12"
                >
                  <Text className="text-label-1 font-medium text-white">
                    {CURRENCY_OPTIONS.find(
                      (option) => option.value === currency,
                    )?.label ?? currency}
                  </Text>
                  <CaretDownSmIcon color={COLORS.white} />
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
          <View className="mt-8 gap-14">
            <Text className="text-label-1 text-secondary font-medium">
              지출수단
            </Text>
            <View className="flex-row gap-8">
              {PAYMENT_METHOD_OPTIONS.map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: payment === option }}
                  onPress={() => setPayment(option)}
                  className={`rounded-8 h-[46px] flex-1 items-center justify-center ${payment === option ? 'bg-sky-40' : 'border-gray-2 border bg-white'}`}
                >
                  <Text
                    className={`text-body-2 font-medium ${payment === option ? 'text-white' : 'text-secondary'}`}
                  >
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View className="gap-10">
            <ExpenseSelectionRow
              label="정산 대상자"
              value="선택하기"
              onPress={handleOpenParticipants}
            />
            {selectedParticipants.length > 0 ? (
              <View className="flex-row flex-wrap gap-x-6 gap-y-4">
                {participants
                  .filter((participant) =>
                    selectedParticipants.includes(participant.tripMemberId),
                  )
                  .map((participant) => (
                    <View
                      key={participant.tripMemberId}
                      className="rounded-6 bg-sky-10 h-32 items-center justify-center px-8"
                    >
                      <Text className="text-caption-1 font-semibold text-sky-50">
                        {participantName(participant)}
                      </Text>
                    </View>
                  ))}
              </View>
            ) : null}
          </View>
          <ExpenseSelectionRow
            label="결제자"
            value={selectedPayer ? participantName(selectedPayer) : '선택하기'}
            onPress={handleOpenPayer}
          />
          <View className="gap-10">
            <Text className="text-label-1 text-secondary font-medium">
              결제 일시
            </Text>
            <View ref={dateFieldRef} collapsable={false}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="결제 일시 선택"
                onPress={handleOpenDatePicker}
                className="rounded-8 border-gray-2 h-[44px] flex-row items-center gap-8 border px-16"
              >
                <CalendarIcon color={COLORS['gray-6']} />
                <Text className="text-label-1 text-strong flex-1 font-medium">
                  {paidDate.replaceAll('-', '.')}
                </Text>
                <CaretDownSmIcon color={COLORS['gray-6']} />
              </Pressable>
            </View>
          </View>
          <View className="gap-10">
            <View className="flex-row items-center justify-between gap-8">
              <Text className="text-label-1 text-secondary font-medium">
                환율
              </Text>
              {shouldFetchReference && referenceRate.isError ? (
                <Text className="text-caption-1 text-red-alert-dark shrink text-right font-semibold">
                  환율 정보를 불러오지 못했어요. 직접 입력해주세요.
                </Text>
              ) : (
                <Text className="text-caption-1 text-muted shrink text-right font-semibold">
                  {formatExchangeRateBasis({
                    currency,
                    exchangeRateSource: isRateAuto ? 'AUTO' : 'MANUAL',
                    exchangeRateProvider: rateOrigin?.provider ?? null,
                    exchangeRateBaseDate: rateOrigin?.baseDate ?? null,
                  })}
                </Text>
              )}
            </View>
            <View className="h-48 flex-row items-center gap-8">
              <View className="flex-1 flex-row items-center gap-4">
                <CurrencyFlag currency={currency} />
                <View className="border-sky-30 h-48 flex-1 flex-row items-center border-b px-4">
                  <Text className="text-body-2 text-strong flex-1 font-medium">
                    1
                  </Text>
                  <Text className="text-caption-1 text-strong">{currency}</Text>
                </View>
              </View>
              <Text className="text-body-2 text-strong">=</Text>
              <View className="flex-1 flex-row items-center gap-4">
                <CurrencyFlag currency="KRW" />
                <View className="border-sky-30 h-48 flex-1 flex-row items-center border-b px-4">
                  <TextInput
                    accessibilityLabel="원화 환율"
                    value={formatMoneyInput(exchangeRate)}
                    onChangeText={handleChangeExchangeRate}
                    editable={currency !== 'KRW'}
                    keyboardType="decimal-pad"
                    placeholder="환율"
                    placeholderTextColor={COLORS['gray-5']}
                    className="text-strong flex-1 p-0"
                  />
                  <Text className="text-caption-1 text-strong">KRW</Text>
                </View>
              </View>
            </View>
            {isReferenceFetching ? (
              <Text className="text-caption-1 text-secondary">
                결제일 기준 환율을 불러오고 있어요.
              </Text>
            ) : null}
            {isRateAuto && rateOrigin && rateOrigin.baseDate !== paidDate ? (
              <Text className="text-caption-1 text-secondary">
                결제일 이전의 고시 환율을 적용했어요.
              </Text>
            ) : null}
            {currency !== 'KRW' ? (
              // TODO: 내 환율 목록 (등록 화면과 같이 비활성)
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: true }}
                disabled
                className="rounded-12 border-sky-30 h-[34px] items-center justify-center border"
              >
                <Text className="text-label-1 text-sky-80 font-medium">
                  내 환율 가져오기
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
        <View className="min-h-[80px] flex-1 gap-4 pt-8">
          {rateError ? (
            <Text className="text-caption-1 text-red-alert-dark">
              {rateError}
            </Text>
          ) : null}
        </View>
        <Button
          label="다음"
          variant={isValid ? 'primary' : 'secondary'}
          onPress={handleNext}
        />
      </ScrollView>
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
        onClose={handleCloseParticipants}
        onConfirm={handleConfirmParticipants}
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
        isBusy: updateMutation.isBusy,
        isSaving,
      }}
    >
      {children}
    </ExpenseEditViewsContext.Provider>
  );
}
