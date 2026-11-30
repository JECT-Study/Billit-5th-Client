import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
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
} from '@/features/expense/creation/components/ExpenseFormFields';
import { ExpenseParticipantSheet } from '@/features/expense/creation/components/ExpenseParticipantSheet';
import {
  EXPENSE_NAME_MAX_LENGTH,
  hasMissingExpenseFields,
  validateExpense,
} from '@/features/expense/creation/expenseValidation';
import { useReferenceExchangeRate } from '@/features/expense/creation/hooks/useReferenceExchangeRate';
import {
  formatMoneyInput,
  unformatMoneyInput,
} from '@/features/expense/creation/moneyInput';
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

function leaveToExpenseDetail(tripId: string, expenseId: string) {
  if (router.canGoBack()) router.back();
  else
    router.replace({
      pathname: '/trips/[tripId]/expenses/[expenseId]',
      params: { tripId, expenseId },
    });
}

// 수정 화면을 스택에서 빼고 상세로 돌아간다.
function dismissToExpenseDetail(tripId: string, expenseId: string) {
  const destination = {
    pathname: '/trips/[tripId]/expenses/[expenseId]' as const,
    params: { tripId, expenseId },
  };
  if (router.canDismiss()) router.dismissTo(destination);
  else router.replace(destination);
}

type ExpenseEditScreenProps = {
  tripId: string | undefined;
  expenseId: string | undefined;
  lockToken: string | undefined;
  expiresAt: string | undefined;
};

export function ExpenseEditScreen({
  tripId,
  expenseId,
  lockToken,
  expiresAt,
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
    />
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
};

// 잠금은 폼과 미리보기를 오가는 동안 계속 유지되므로 두 화면보다 위에서 관리한다.
function ExpenseEditSession({
  tripId,
  expenseId,
  lockToken,
  expiresAt,
}: ExpenseEditSessionProps) {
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
    leaveToExpenseDetail(tripId, expenseId);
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
    />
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
};

// TODO(EXP-FORM): 품목별 입력 머지 후 등록 폼과 공통화
function ExpenseEditContent({
  tripId,
  expenseId,
  lockToken,
  lockSession,
  expense,
  trip,
  onExit,
}: ExpenseEditContentProps) {
  const insets = useSafeAreaInsets();
  const [initial] = useState(() => toExpenseEditFormValues(expense));
  const {
    currentMemberId,
    participants,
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
  const dateFieldRef = useRef<View>(null);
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
  const {
    exchangeRate,
    shouldFetchReference,
    isManualRateChanged,
    isRateAuto,
    rateOrigin,
  } = getEditExchangeRate({
    initial,
    currency,
    paidDate,
    manualRate: effectiveManualRate,
    referenceRate: isReferenceEnabled ? referenceRate.data : undefined,
  });
  const isReferenceFetching = shouldFetchReference && referenceRate.isFetching;

  const { original, discounted, rate, isValid } = validateExpense({
    tripId,
    tripStatus: trip.status,
    currency,
    name,
    amount,
    discount,
    exchangeRate,
    participants,
    participantIds: selectedParticipants,
    payerId,
    isRateFetching: isReferenceFetching,
  });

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
    leaveToExpenseDetail(tripId, expenseId);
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
    if (!isValid || original === null || discounted === null || rate === null)
      return;
    // TODO(EXP-MANUAL-RATE): 수정 후 내 환율 등록(manualRateRequest)은 실패 처리 방식을 정한 뒤 연결한다.
    const { request } = makeExpenseUpdateRequest({
      name,
      currency,
      paidDate,
      payment,
      payerId,
      isPayerCurrentMember:
        selectedPayer?.memberId != null &&
        selectedPayer.memberId === currentMemberId,
      original,
      discounted,
      rate,
      isManualRateChanged,
      participantIds: selectedParticipants,
      rateOrigin,
    });
    setReviewRequest(request);
  }

  const handleReviewBack = useCallback(() => {
    setReviewRequest(null);
  }, []);
  function handleReviewClose() {
    leaveToExpenseDetail(tripId, expenseId);
  }
  async function handleSave() {
    if (!reviewRequest) return;
    const result = await updateMutation.save(reviewRequest);
    if (result?.status === 'saved') dismissToExpenseDetail(tripId, expenseId);
    if (result?.status === 'rejected') onExit(result.message);
  }

  if (reviewRequest)
    return (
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
    );

  return (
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
          {/* 품목별 수정은 이번 범위가 아니라 탭을 보이되 누를 수 없게 둔다. */}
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
          <ExpenseInput
            label="할인 금액 (선택)"
            placeholder="총 할인 금액을 입력해주세요"
            value={discount}
            onChangeText={handleChangeDiscount}
            numeric
            prefix={CURRENCY_SYMBOLS[currency]}
          />
        </View>
        <View className="min-h-[80px] flex-1 gap-4 pt-8">
          {amount && original === null ? (
            <Text className="text-caption-1 text-red-alert-dark">
              {currency === 'KRW' || currency === 'JPY'
                ? '금액은 1 단위로 입력해주세요.'
                : '금액은 소수점 둘째 자리까지 입력해주세요.'}
            </Text>
          ) : null}
          {discount &&
          (discounted === null ||
            (original !== null && discounted > original)) ? (
            <Text className="text-caption-1 text-red-alert-dark">
              할인 금액은 총 금액 이하로 입력해주세요.
            </Text>
          ) : null}
          {exchangeRate && (rate === null || rate <= 0n) ? (
            <Text className="text-caption-1 text-red-alert-dark">
              환율은 0보다 큰 금액으로 소수점 둘째 자리까지 입력해주세요.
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
        participants={participants}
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
}
