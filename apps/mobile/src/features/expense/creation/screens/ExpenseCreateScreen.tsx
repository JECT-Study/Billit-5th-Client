import { router, useNavigation } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  InteractionManager,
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

import { useExpenseExchangeRate } from '@/features/expense/creation/hooks/useExpenseExchangeRate';
import { useExpenseReview } from '@/features/expense/creation/hooks/useExpenseReview';
import { ExpenseExchangeRateField } from '@/features/expense/shared/components/ExpenseExchangeRateField';
import { useExpenseParticipants } from '@/features/expense/creation/hooks/useExpenseParticipants';
import { ExpenseReviewScreen } from '@/features/expense/creation/screens/ExpenseReviewScreen';
import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import { ExpenseItemSection } from '@/features/expense/shared/components/ExpenseItemSection';
import { ExpensePaymentFields } from '@/features/expense/shared/components/ExpensePaymentFields';
import { useExpenseItems } from '@/features/expense/shared/hooks/useExpenseItems';
import { validateExpenseItems } from '@/features/expense/shared/expenseItemValidation';
import { decimalString } from '@/features/expense/shared/expenseCalculation';
import { ExpenseParticipantSheet } from '@/features/expense/creation/components/ExpenseParticipantSheet';
import { ExpenseInput } from '@/features/expense/shared/components/ExpenseFormFields';
import {
  CURRENCY_CODES,
  CURRENCY_OPTIONS,
  CURRENCY_SYMBOLS,
  type Currency,
} from '@/shared/currency';
import {
  EXPENSE_NAME_MAX_LENGTH,
  hasMissingExpenseFields,
  validateExpense,
} from '@/features/expense/shared/expenseValidation';
import { ReceiptScanDialog } from '@/features/expense/receipt/components/ReceiptScanDialog';
import { ReceiptPermissionDialog } from '@/features/expense/receipt/components/ReceiptPermissionDialog';
import {
  useReceiptRecognition,
  type RecognizedExpense,
} from '@/features/expense/receipt/hooks/useReceiptRecognition';
import { useReceiptScan } from '@/features/expense/receipt/hooks/useReceiptScan';
import { toReceiptItems } from '@/features/expense/receipt/receiptFormValues';
import type { ReceiptSplitType } from '@/features/expense/receipt/services/receiptRecognitionApi';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import { Button } from '@/shared/ui/Button';
import { DropdownMenu } from '@/shared/ui/DropdownMenu';
import { DatePicker, toDateString } from '@/shared/ui/DatePicker';
import { GradientBackground } from '@/shared/ui/GradientBackground';
import type { PopoverAnchor } from '@/shared/ui/popoverPosition';
import { CameraFillIcon, TriangleDownFillIcon } from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

type ExpenseCreateViews = { form: ReactNode; review: ReactNode };
const ExpenseCreateViewsContext = createContext<ExpenseCreateViews | null>(
  null,
);

export function ExpenseCreateFormStepScreen() {
  return useContext(ExpenseCreateViewsContext)?.form ?? null;
}

export function ExpenseCreateReviewStepScreen() {
  return useContext(ExpenseCreateViewsContext)?.review ?? null;
}

type ExpenseCreateScreenProps = {
  tripId: string | undefined;
  initialReceiptUri?: string;
  initialReceiptResult?: string;
  children: ReactNode;
};

export function ExpenseCreateScreen({
  tripId,
  initialReceiptUri,
  initialReceiptResult,
  children,
}: ExpenseCreateScreenProps) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { data: trip } = useTripQuery(tripId);
  const {
    currentMemberId,
    participants,
    selectedParticipants,
    pendingParticipants,
    effectivePayerId,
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
  } = useExpenseParticipants(trip);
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

  function handleRateFocus() {
    isRateFocused.current = true;
    if (Keyboard.isVisible())
      scrollRef.current?.scrollToEnd({ animated: true });
  }

  function handleRateBlur() {
    isRateFocused.current = false;
  }
  const [dateAnchor, setDateAnchor] = useState<PopoverAnchor | null>(null);
  const [paidDate, setPaidDate] = useState(() => toDateString(new Date()));
  const [name, handleChangeName] = useState('');
  const [toastSequence, setToastSequence] = useState(0);
  const [toastMessage, setToastMessage] = useState('');
  const [amount, handleChangeAmount] = useState('');
  const [discount, handleChangeDiscount] = useState('');
  const [payment, setPayment] = useState('현금');
  const [splitType, setSplitType] = useState<ReceiptSplitType>('EQUAL');
  const itemForm = useExpenseItems(participants);
  const { items, itemParticipants, handleReplaceItems } = itemForm;

  const { review, openReview } = useExpenseReview();
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | null>(
    null,
  );
  const [isCurrencyMenuOpen, setIsCurrencyMenuOpen] = useState(false);
  const currency = selectedCurrency ?? trip?.baseCurrency;
  const rateField = useExpenseExchangeRate(currency, paidDate);
  const { exchangeRate, referenceRate } = rateField;

  function handleSelectCurrency(value: string) {
    if (CURRENCY_CODES.some((code) => code === value)) {
      setSelectedCurrency(value as Currency);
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
    if (router.canGoBack()) router.back();
    else router.replace('/trips');
  }

  const effectiveParticipants =
    splitType === 'EQUAL' ? selectedParticipants : itemParticipants;
  const {
    paidAmount,
    discountAmount,
    rate,
    isValid: isCommonValid,
    isOriginalAmountExceeded,
    isKrwAmountExceeded,
  } = validateExpense({
    tripId,
    tripStatus: trip?.status,
    currency,
    name,
    amount,
    discount: splitType === 'BY_ITEM' ? discount : '',
    exchangeRate,
    participants,
    participantIds: effectiveParticipants,
    payerId: effectivePayerId,
    isRateFetching: rateField.isFetching,
  });
  const itemResult =
    currency && paidAmount !== null && discountAmount !== null
      ? validateExpenseItems(items, currency, paidAmount, discountAmount)
      : null;
  const isValid =
    isCommonValid && (splitType === 'EQUAL' || Boolean(itemResult?.valid));
  const amountFormatMessage =
    currency === 'KRW' || currency === 'JPY'
      ? '0 이상의 숫자로 입력해주세요. (정수 최대 10자리)'
      : '0 이상의 숫자로 입력해주세요. (정수 최대 10자리, 소수점 최대 2자리)';
  const amountError =
    amount && paidAmount === null ? amountFormatMessage : undefined;
  const hasItemAmount = items.some((item) => item.amount !== '');
  // 부족은 화면 차액을, 초과는 전체 할인까지 반영한 서버 기준 차액을 안내한다
  const difference =
    itemResult?.amountStatus && currency
      ? formatExpenseAmount(
          decimalString(
            itemResult.amountStatus === 'excess'
              ? -itemResult.amountRemainder
              : itemResult.displayRemainder > 0n
                ? itemResult.displayRemainder
                : 0n,
          ),
          currency,
        )
      : '';
  const amountMismatchError =
    splitType !== 'BY_ITEM' || !hasItemAmount || !itemResult
      ? undefined
      : itemResult.amountStatus === 'excess'
        ? `품목별 금액의 총합이 총 금액보다 ${difference} 넘어요.`
        : itemResult.amountStatus === 'inconsistent'
          ? '품목 금액과 전체 할인을 확인해주세요. 총 결제금액과 일치하지 않아요.'
          : itemResult.amountStatus === 'distributable'
            ? `품목별 금액의 총합이 총 금액보다 ${difference} 적어요.`
            : undefined;
  const discountError =
    discount && discountAmount === null
      ? amountFormatMessage
      : isOriginalAmountExceeded
        ? '총 금액과 할인 금액의 합계는 정수 최대 10자리로 입력해주세요.'
        : splitType === 'BY_ITEM' && itemResult?.isOriginalAmountExceeded
          ? '총 금액과 전체 할인, 품목 할인 합계는 정수 최대 10자리로 입력해주세요.'
          : undefined;
  const rateError =
    exchangeRate && (rate === null || rate <= 0n)
      ? '0보다 큰 숫자로 입력해주세요. (정수 최대 10자리, 소수점 최대 2자리)'
      : isKrwAmountExceeded
        ? '원화 환산 금액은 정수 최대 10자리로 입력해주세요.'
        : undefined;

  function handleReview() {
    if (
      !isValid &&
      hasMissingExpenseFields({
        name,
        amount,
        currency,
        exchangeRate,
        payerId: effectivePayerId,
        participantIds: effectiveParticipants,
      })
    ) {
      setToastMessage('필수 입력란을 채워주세요!');
      setToastSequence((current) => current + 1);
    } else if (splitType === 'BY_ITEM' && itemResult && !itemResult.valid) {
      setToastMessage('품목 정보와 금액을 확인해주세요.');
      setToastSequence((current) => current + 1);
    }
    if (
      !isValid ||
      !tripId ||
      (splitType === 'BY_ITEM' && !itemResult?.valid) ||
      !currency ||
      !effectivePayerId ||
      paidAmount === null ||
      discountAmount === null ||
      rate === null
    )
      return;
    const common = {
      name,
      currency,
      paidDate,
      payment,
      payerId: effectivePayerId,
      paidAmount,
      discountAmount,
      rate,
      referenceRate,
    };
    if (splitType === 'EQUAL') {
      openReview({
        ...common,
        splitType,
        participantIds: selectedParticipants,
      });
    } else if (itemResult) {
      openReview({ ...common, splitType, itemResult });
    }
    router.push({
      pathname: '/trips/[tripId]/expenses/new/review',
      params: { tripId },
    });
  }

  function showToast(message: string) {
    setToastMessage(message);
    setToastSequence((current) => current + 1);
  }

  function applyReceipt({ values, splitType, items }: RecognizedExpense) {
    setSplitType(splitType);
    handleChangeName(values.name ?? '');
    setPaidDate(values.paidDate ?? toDateString(new Date()));
    setSelectedCurrency(values.currency ?? null);
    handleChangeAmount(values.amount ?? '');
    handleChangeDiscount(values.discount ?? '');
    handleReplaceItems(toReceiptItems(items, randomUUID));
    showToast('영수증 내용을 불러왔어요. 확인 후 수정해주세요.');
  }

  const initialResultApplied = useRef(false);
  useEffect(() => {
    if (!initialReceiptResult || initialResultApplied.current) return;
    const task = InteractionManager.runAfterInteractions(() => {
      if (initialResultApplied.current) return;
      initialResultApplied.current = true;
      try {
        applyReceipt(JSON.parse(initialReceiptResult) as RecognizedExpense);
      } catch {
        showToast('영수증 인식 결과를 불러오지 못했어요.');
      }
    });
    return () => task.cancel();
    // 최초 진입 시 한 번만 적용한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialReceiptResult]);

  const { recognize, isPending: isRecognizingReceipt } = useReceiptRecognition(
    tripId,
    initialReceiptUri,
    applyReceipt,
    showToast,
  );
  const scan = useReceiptScan(
    (image) => recognize({ image, mode: splitType }),
    showToast,
  );
  const isReadingReceipt = scan.isPicking || isRecognizingReceipt;

  function handleOpenScanDialog() {
    if (isReadingReceipt) return;
    Keyboard.dismiss();
    setIsCurrencyMenuOpen(false);
    scan.handleOpen();
  }

  function handleDismissToast() {
    setToastSequence(0);
  }
  function handleReviewRejected(message: string) {
    setToastMessage(message);
    setToastSequence((current) => current + 1);
    router.back();
  }
  function handleDone() {
    if (navigation.canGoBack()) navigation.goBack();
    else if (tripId)
      router.replace({ pathname: '/trips/[tripId]', params: { tripId } });
    else router.replace('/trips');
  }
  function handleSaveComplete() {
    if (!tripId) return;
    const destination = {
      pathname: '/trips/[tripId]' as const,
      params: { tripId, expenseAdded: '1' },
    };
    if (router.canDismiss()) router.dismissTo(destination);
    else router.replace(destination);
  }
  const reviewScreen =
    review && tripId ? (
      <ExpenseReviewScreen
        tripId={tripId}
        request={review.request}
        idempotencyKey={review.idempotencyKey}
        participants={participants}
        currentMemberId={currentMemberId}
        onBack={() => router.back()}
        onDone={handleDone}
        onSaved={handleSaveComplete}
        onRejected={handleReviewRejected}
      />
    ) : null;

  const formScreen = (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <View
        pointerEvents="none"
        className="absolute inset-x-0 top-0"
        style={{ height: 372 }}
      >
        <GradientBackground
          startColor={COLORS['sky-20']}
          endColor={COLORS['sky-20']}
          endOpacity={0}
        />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <NavigationHeader
          title="지출 추가하기"
          onPressBack={handlePressBack}
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="영수증으로 입력하기"
              accessibilityState={{ disabled: isReadingReceipt }}
              disabled={isReadingReceipt}
              hitSlop={8}
              onPress={handleOpenScanDialog}
            >
              <CameraFillIcon />
            </Pressable>
          }
        />
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: insets.bottom + 24,
            flexGrow: 1,
          }}
        >
          <View className="mb-24 flex-row">
            {(['EQUAL', 'BY_ITEM'] as const).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="tab"
                accessibilityState={{ selected: splitType === option }}
                onPress={() => setSplitType(option)}
                className={`h-40 flex-1 items-center justify-center ${splitType === option ? 'border-gray-6 border-b' : ''}`}
              >
                <Text
                  className={`text-label-1 ${splitType === option ? 'text-strong font-medium' : 'text-secondary'}`}
                >
                  {option === 'EQUAL' ? '총지출 기록' : '품목별 기록'}
                </Text>
              </Pressable>
            ))}
          </View>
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
                prefix={currency ? CURRENCY_SYMBOLS[currency] : undefined}
                suffix={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="결제 통화 선택"
                    accessibilityState={{ expanded: isCurrencyMenuOpen }}
                    onPress={() => setIsCurrencyMenuOpen((open) => !open)}
                    className="rounded-24 h-28 flex-row items-center bg-sky-50 pl-12 pr-8"
                  >
                    <Text className="text-label-1 font-medium text-white">
                      {CURRENCY_OPTIONS.find(
                        (option) => option.value === currency,
                      )?.label ?? '통화 선택'}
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
            {splitType === 'BY_ITEM' ? (
              <ExpenseInput
                label="전체 할인 (선택)"
                placeholder="쿠폰 등 전체 할인금액을 입력해주세요"
                value={discount}
                onChangeText={handleChangeDiscount}
                numeric
                errorMessage={discountError || undefined}
                prefix={currency ? CURRENCY_SYMBOLS[currency] : undefined}
              />
            ) : null}
            {splitType === 'BY_ITEM' ? (
              <ExpenseItemSection
                itemForm={itemForm}
                validation={itemResult}
                difference={difference}
                participants={participants}
                currency={currency}
                getName={participantName}
              />
            ) : null}
            {splitType === 'BY_ITEM' ? (
              <View
                className="bg-gray-3 h-6"
                style={{ marginHorizontal: -24 }}
              />
            ) : null}
            <ExpensePaymentFields
              payment={payment}
              setPayment={setPayment}
              splitType={splitType}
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
              {...rateField}
              currency={currency}
              rateError={rateError || undefined}
              tripId={tripId}
              onFocusExchangeRate={handleRateFocus}
              onBlurExchangeRate={handleRateBlur}
            />
          </View>
          <View className="min-h-30 flex-1" />
          <Button
            label="다음"
            variant={isValid ? 'primary' : 'secondary'}
            onPress={handleReview}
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
      <ReceiptScanDialog {...scan.scanDialog} />
      <ReceiptPermissionDialog {...scan.permissionDialog} />
      {isRecognizingReceipt ? (
        <View
          accessibilityViewIsModal
          accessibilityLiveRegion="polite"
          className="absolute inset-0 items-center justify-center gap-12 bg-black/60"
        >
          <ActivityIndicator color={COLORS.white} />
          <Text className="text-body-2 font-medium text-white">
            영수증을 읽고 있어요
          </Text>
        </View>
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

  return (
    <ExpenseCreateViewsContext.Provider
      value={{ form: formScreen, review: reviewScreen }}
    >
      {children}
    </ExpenseCreateViewsContext.Provider>
  );
}
