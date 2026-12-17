import { router, useNavigation } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  InteractionManager,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { useExpenseExchangeRate } from '@/features/expense/creation/hooks/useExpenseExchangeRate';
import { useExpenseReview } from '@/features/expense/creation/hooks/useExpenseReview';
import { ExpenseExchangeRateField } from '@/features/expense/shared/components/ExpenseExchangeRateField';
import { toPaymentMethod } from '@/features/expense/creation/services/expenseCreationRequest';
import { ExchangeRateSelectScreen } from '@/features/exchangeRate';
import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';
import { useExpenseParticipants } from '@/features/expense/shared/hooks/useExpenseParticipants';
import { ExpenseReviewScreen } from '@/features/expense/creation/screens/ExpenseReviewScreen';
import {
  ExpenseItemSection,
  ExpenseRemainderSection,
} from '@/features/expense/shared/components/ExpenseItemSection';
import { ExpensePaymentFields } from '@/features/expense/shared/components/ExpensePaymentFields';
import { useExpenseItems } from '@/features/expense/shared/hooks/useExpenseItems';
import { getExpenseFormErrors } from '@/features/expense/shared/expenseFormErrors';
import {
  hasMissingExpenseItemFields,
  validateExpenseItem,
  validateExpenseItems,
} from '@/features/expense/shared/expenseItemValidation';
import { ExpenseParticipantSheet } from '@/features/expense/creation/components/ExpenseParticipantSheet';
import {
  markReceiptApplied,
  startExpenseTracking,
} from '@/features/expense/creation/expenseTracking';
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
import {
  useReceiptRecognition,
  type RecognizedExpense,
} from '@/features/expense/receipt/hooks/useReceiptRecognition';
import { useReceiptScan } from '@/features/expense/receipt/hooks/useReceiptScan';
import { toReceiptItems } from '@/features/expense/receipt/receiptFormValues';
import type { ReceiptSplitType } from '@/features/expense/receipt/services/receiptRecognitionApi';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import { Button } from '@/shared/ui/Button';
import { CameraPermissionDialog } from '@/shared/ui/CameraPermissionDialog';
import { DropdownMenu } from '@/shared/ui/DropdownMenu';
import { DatePicker, toDateString } from '@/shared/ui/DatePicker';
import { ImageSourceDialog } from '@/shared/ui/ImageSourceDialog';
import type { PopoverAnchor } from '@/shared/ui/popoverPosition';
import { CameraFillIcon, TriangleDownFillIcon } from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

const EXPENSE_NAME_OPTIONS = ['밥', '교통', '음료', '쇼핑'].map((value) => ({
  value,
  label: value,
}));

type ExpenseCreateViews = {
  form: ReactNode;
  review: ReactNode;
  rateSelect: ReactNode;
};
const ExpenseCreateViewsContext = createContext<ExpenseCreateViews | null>(
  null,
);

export function ExpenseCreateFormStepScreen() {
  return useContext(ExpenseCreateViewsContext)?.form ?? null;
}

export function ExpenseCreateReviewStepScreen() {
  return useContext(ExpenseCreateViewsContext)?.review ?? null;
}

export function ExpenseCreateRateSelectStepScreen() {
  return useContext(ExpenseCreateViewsContext)?.rateSelect ?? null;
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
  const amountInputRef = useRef<TextInput>(null);
  const nameFieldRef = useRef<View>(null);
  const amountFieldRef = useRef<View>(null);
  const discountFieldRef = useRef<View>(null);
  const participantFieldRef = useRef<View>(null);
  const payerFieldRef = useRef<View>(null);
  const rateFieldRef = useRef<View>(null);
  const itemErrorFieldRefs = useRef<Record<string, View | null>>({});
  const scrollOffset = useRef(0);
  const [scrollPosition] = useState(() => new Animated.Value(0));
  const handleScrollOffset = useCallback(
    (event: { nativeEvent: { contentOffset: { y: number } } }) => {
      scrollOffset.current = event.nativeEvent.contentOffset.y;
    },
    [],
  );
  const handleAnimatedScroll = useMemo(
    () =>
      Animated.event(
        [{ nativeEvent: { contentOffset: { y: scrollPosition } } }],
        {
          useNativeDriver: true,
          listener: handleScrollOffset,
        },
      ),
    [handleScrollOffset, scrollPosition],
  );
  const [amountFieldY, setAmountFieldY] = useState(0);
  const [amountFieldHeight, setAmountFieldHeight] = useState(0);
  const [detailsY, setDetailsY] = useState(0);
  const [paymentDividerY, setPaymentDividerY] = useState(0);
  const stickyTravel = Math.max(
    0,
    detailsY + paymentDividerY - amountFieldY - amountFieldHeight,
  );
  const errorScrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keyboardHideSubscription = useRef<{ remove: () => void } | null>(null);
  useEffect(
    () => () => {
      if (errorScrollTimer.current) clearTimeout(errorScrollTimer.current);
      keyboardHideSubscription.current?.remove();
    },
    [],
  );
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
  const [shouldShowRequiredErrors, setShouldShowRequiredErrors] =
    useState(false);
  const [toastVariant, setToastVariant] = useState<'standard' | 'compact'>(
    'standard',
  );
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
  const [isNameMenuOpen, setIsNameMenuOpen] = useState(false);
  const currency = selectedCurrency ?? trip?.baseCurrency;
  const isPayerMe =
    selectedPayer?.memberId != null &&
    selectedPayer.memberId === currentMemberId;
  const { selectPersonalRate, isRateFetching, ...rateField } =
    useExpenseExchangeRate(tripId, {
      currency,
      paidDate,
      isPayerMe,
      exchangeMethod: toPaymentMethod(payment),
    });
  const { exchangeRate, referenceRate } = rateField;

  function handleOpenRateSelect() {
    if (!tripId) return;
    router.push({
      pathname: '/trips/[tripId]/expenses/new/rate-select',
      params: { tripId },
    });
  }

  function handleCloseRateSelect() {
    router.back();
  }

  function handleSelectPersonalRate(record: PersonalRate) {
    selectPersonalRate(record);
    router.back();
  }

  function handleSelectCurrency(value: string) {
    if (CURRENCY_CODES.some((code) => code === value)) {
      setSelectedCurrency(value as Currency);
      setIsCurrencyMenuOpen(false);
    }
  }

  function handleSelectExpenseName(value: string) {
    handleChangeName(value);
    setIsNameMenuOpen(false);
    Keyboard.dismiss();
  }

  function handleTypeExpenseName(value: string) {
    handleChangeName(value);
    setIsNameMenuOpen(false);
  }

  function closeInputOverlays() {
    Keyboard.dismiss();
    setIsNameMenuOpen(false);
    setIsCurrencyMenuOpen(false);
  }

  function handleOpenDatePicker() {
    function measureDateField() {
      dateFieldRef.current?.measureInWindow((_x, y, _width, height) => {
        setDateAnchor({ top: y, bottom: y + height });
      });
    }
    setIsNameMenuOpen(false);
    setIsCurrencyMenuOpen(false);
    if (!Keyboard.isVisible()) {
      measureDateField();
      return;
    }
    // 키보드가 내려가며 화면 위치가 바뀌므로 다 내려간 뒤에 위치를 잰다.
    const subscription = Keyboard.addListener('keyboardDidHide', () => {
      subscription.remove();
      measureDateField();
    });
    Keyboard.dismiss();
  }

  function handleOpenParticipantSheet() {
    closeInputOverlays();
    handleOpenParticipants();
  }

  function handleOpenPayerSheet() {
    closeInputOverlays();
    handleOpenPayer();
  }

  function handleSelectSplitType(option: ReceiptSplitType) {
    closeInputOverlays();
    setSplitType(option);
  }

  function changePayment(option: string) {
    closeInputOverlays();
    setPayment(option);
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
  // 1/N 지출에는 할인을 넣을 수 없다.
  const formDiscount = splitType === 'BY_ITEM' ? discount : '';
  const validation = validateExpense({
    tripId,
    tripStatus: trip?.status,
    currency,
    name,
    amount,
    discount: formDiscount,
    exchangeRate,
    participants,
    participantIds: effectiveParticipants,
    payerId: effectivePayerId,
    isRateFetching,
  });
  const { paidAmount, discountAmount, rate } = validation;
  const itemResult =
    currency && paidAmount !== null && discountAmount !== null
      ? validateExpenseItems(items, currency, paidAmount, discountAmount)
      : null;
  const isValid =
    validation.isValid && (splitType === 'EQUAL' || Boolean(itemResult?.valid));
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
    splitType,
    items,
    itemResult,
  });

  function handleReview() {
    if (!isValid) {
      setShouldShowRequiredErrors(true);
      let target: View | null = null;
      let itemKey: string | null = null;
      if (!name.trim() || name.length > EXPENSE_NAME_MAX_LENGTH) {
        target = nameFieldRef.current;
      } else if (!currency || paidAmount === null) {
        target = amountFieldRef.current;
      } else if (splitType === 'BY_ITEM') {
        for (const item of items) {
          const result = validateExpenseItem(item, currency);
          if (!result.isNameValid) itemKey = `${item.id}:name`;
          else if (result.amount === null) itemKey = `${item.id}:amount`;
          else if (!item.participantIds.length)
            itemKey = `${item.id}:participants`;
          else if (!result.isDiscountValid) itemKey = `${item.id}:discount`;
          if (itemKey) break;
        }
        if (!itemKey && discountError) target = discountFieldRef.current;
        else if (!itemKey && amountMismatchError)
          target = amountFieldRef.current;
      }
      if (
        !target &&
        !itemKey &&
        splitType === 'EQUAL' &&
        !selectedParticipants.length
      )
        target = participantFieldRef.current;
      if (!target && !itemKey && !selectedPayer) target = payerFieldRef.current;
      if (
        !target &&
        !itemKey &&
        !isRateFetching &&
        (rate === null || rate <= 0n || rateError)
      )
        target = rateFieldRef.current;
      if (target || itemKey) scrollToError(target, itemKey);
    }
    if (
      !isValid &&
      (hasMissingExpenseFields({
        name,
        amount,
        currency,
        exchangeRate,
        payerId: effectivePayerId,
        participantIds: effectiveParticipants,
      }) ||
        (splitType === 'BY_ITEM' && hasMissingExpenseItemFields(items)))
    ) {
      showToast('필수 입력란을 채워주세요!');
    } else if (splitType === 'BY_ITEM' && itemResult && !itemResult.valid) {
      showToast('품목 정보와 금액을 확인해주세요.');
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

  function scrollToError(target: View | null, itemKey: string | null) {
    if (errorScrollTimer.current) clearTimeout(errorScrollTimer.current);
    keyboardHideSubscription.current?.remove();
    function scheduleScroll() {
      keyboardHideSubscription.current?.remove();
      keyboardHideSubscription.current = null;
      errorScrollTimer.current = setTimeout(() => {
        const field = itemKey ? itemErrorFieldRefs.current[itemKey] : target;
        const scroll = scrollRef.current;
        if (!field || !scroll) return;
        scroll.getNativeScrollRef()?.measureInWindow((_x, scrollY) => {
          field.measureInWindow((_fieldX, fieldY) => {
            const stickyHeight =
              splitType === 'BY_ITEM' ? amountFieldHeight : 0;
            scroll.scrollTo({
              y: Math.max(
                0,
                scrollOffset.current + fieldY - scrollY - 16 - stickyHeight,
              ),
              animated: true,
            });
          });
        });
      }, 350);
    }
    if (Keyboard.isVisible()) {
      keyboardHideSubscription.current = Keyboard.addListener(
        'keyboardDidHide',
        scheduleScroll,
      );
      Keyboard.dismiss();
    } else scheduleScroll();
  }

  function showToast(
    message: string,
    variant: 'standard' | 'compact' = 'standard',
  ) {
    setToastMessage(message);
    setToastVariant(variant);
    setToastSequence((current) => current + 1);
  }

  function applyReceipt({ values, splitType, items }: RecognizedExpense) {
    markReceiptApplied();
    setSplitType(splitType);
    handleChangeName(values.name ?? '');
    setPaidDate(values.paidDate ?? toDateString(new Date()));
    setSelectedCurrency(values.currency ?? null);
    handleChangeAmount(values.amount ?? '');
    handleChangeDiscount(values.discount ?? '');
    handleReplaceItems(toReceiptItems(items, randomUUID));
    showToast('영수증 내용을 불러왔어요. 확인 후 수정해주세요.', 'compact');
  }

  useEffect(() => {
    startExpenseTracking(
      initialReceiptResult ? 'quick' : initialReceiptUri ? 'receipt' : 'manual',
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    setIsNameMenuOpen(false);
    scan.handleOpen();
  }

  function handleDismissToast() {
    setToastSequence(0);
  }
  function handleReviewRejected(message: string) {
    showToast(message);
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

  const rateSelectScreen =
    tripId && currency && currency !== 'KRW' ? (
      <ExchangeRateSelectScreen
        tripId={tripId}
        currency={currency}
        onBack={handleCloseRateSelect}
        onSelect={handleSelectPersonalRate}
      />
    ) : null;

  const formScreen = (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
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
        <Animated.ScrollView
          ref={scrollRef}
          onScroll={handleAnimatedScroll}
          scrollEventThrottle={16}
          removeClippedSubviews={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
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
                onPress={() => handleSelectSplitType(option)}
                className={`h-40 flex-1 items-center justify-center border-b ${splitType === option ? 'border-black' : 'border-gray-2'}`}
              >
                <Text
                  className={`text-label-1 ${splitType === option ? 'text-strong font-medium' : 'text-secondary'}`}
                >
                  {option === 'EQUAL' ? '총지출 기록' : '품목별 기록'}
                </Text>
              </Pressable>
            ))}
          </View>
          <View
            ref={nameFieldRef}
            collapsable={false}
            className="mb-24"
            style={{ zIndex: 3 }}
          >
            <ExpenseInput
              label="지출명"
              placeholder="지출 항목명을 입력해주세요"
              value={name}
              errorMessage={
                shouldShowRequiredErrors && !name.trim()
                  ? '지출명을 입력해주세요.'
                  : undefined
              }
              onChangeText={handleTypeExpenseName}
              onSubmitEditing={() => {
                setIsNameMenuOpen(false);
                amountInputRef.current?.focus();
              }}
              onFocus={() => {
                setIsCurrencyMenuOpen(false);
                setIsNameMenuOpen(true);
              }}
              onBlur={() => setIsNameMenuOpen(false)}
              maxLength={EXPENSE_NAME_MAX_LENGTH}
              showCharacterCount={false}
              inputAccessory={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="지출명 기본 항목 선택"
                  accessibilityState={{ expanded: isNameMenuOpen }}
                  hitSlop={8}
                  onPress={() => {
                    setIsCurrencyMenuOpen(false);
                    setIsNameMenuOpen((open) => !open);
                  }}
                >
                  <TriangleDownFillIcon color={COLORS['gray-6']} />
                </Pressable>
              }
            />
            {isNameMenuOpen ? (
              <View
                className="absolute right-0 top-[78px] w-[148px]"
                style={{ zIndex: 4 }}
              >
                <DropdownMenu
                  options={EXPENSE_NAME_OPTIONS}
                  onSelect={handleSelectExpenseName}
                />
              </View>
            ) : null}
          </View>
          <Animated.View
            ref={amountFieldRef}
            collapsable={false}
            className="bg-white pb-24"
            onLayout={(event) => {
              setAmountFieldY(event.nativeEvent.layout.y);
              setAmountFieldHeight(event.nativeEvent.layout.height);
            }}
            style={{
              zIndex: 1,
              transform: [
                {
                  translateY:
                    splitType === 'BY_ITEM'
                      ? scrollPosition.interpolate({
                          inputRange: [
                            amountFieldY,
                            amountFieldY + Math.max(1, stickyTravel),
                          ],
                          outputRange: [0, stickyTravel],
                          extrapolateLeft: 'clamp',
                          extrapolateRight: 'clamp',
                        })
                      : 0,
                },
              ],
            }}
          >
            <ExpenseInput
              label="총 금액"
              inputRef={amountInputRef}
              onFocus={() => setIsNameMenuOpen(false)}
              placeholder="최종 결제금액을 입력해주세요"
              value={amount}
              onChangeText={handleChangeAmount}
              numeric
              errorMessage={
                amountError ||
                amountMismatchError ||
                (shouldShowRequiredErrors && !amount.trim()
                  ? '총 금액을 입력해주세요.'
                  : shouldShowRequiredErrors && !currency
                    ? '통화를 선택해주세요.'
                    : undefined)
              }
              showErrorIcon={Boolean(amountMismatchError && !amountError)}
              prefix={currency ? CURRENCY_SYMBOLS[currency] : undefined}
              suffix={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="결제 통화 선택"
                  accessibilityState={{ expanded: isCurrencyMenuOpen }}
                  onPress={() => {
                    Keyboard.dismiss();
                    setIsNameMenuOpen(false);
                    setIsCurrencyMenuOpen((open) => !open);
                  }}
                  className="rounded-24 bg-gray-8 h-28 flex-row items-center pl-12 pr-8"
                  style={
                    shouldShowRequiredErrors && !currency
                      ? { backgroundColor: COLORS['red-alert-dark'] }
                      : undefined
                  }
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
          </Animated.View>
          <View
            className="gap-24"
            onLayout={(event) => setDetailsY(event.nativeEvent.layout.y)}
          >
            {splitType === 'BY_ITEM' ? (
              <ExpenseItemSection
                itemForm={itemForm}
                participants={participants}
                currency={currency}
                getName={participantName}
                showRequiredErrors={shouldShowRequiredErrors}
                scrollRef={scrollRef}
                onErrorFieldRef={(key, view) => {
                  itemErrorFieldRefs.current[key] = view;
                }}
              />
            ) : null}
            {splitType === 'BY_ITEM' ? (
              <View ref={discountFieldRef} collapsable={false}>
                <ExpenseInput
                  label="전체 할인 금액 (선택)"
                  placeholder="쿠폰 등 전체 할인금액을 입력해주세요"
                  value={discount}
                  onChangeText={handleChangeDiscount}
                  numeric
                  errorMessage={discountError || undefined}
                  prefix={currency ? CURRENCY_SYMBOLS[currency] : undefined}
                />
              </View>
            ) : null}
            {splitType === 'BY_ITEM' ? (
              <ExpenseRemainderSection
                itemForm={itemForm}
                validation={itemResult}
                difference={difference}
              />
            ) : null}
            {splitType === 'BY_ITEM' ? (
              <View
                className="bg-gray-3 h-6"
                style={{ marginHorizontal: -24 }}
                onLayout={(event) =>
                  setPaymentDividerY(event.nativeEvent.layout.y)
                }
              />
            ) : null}
            <ExpensePaymentFields
              payment={payment}
              setPayment={changePayment}
              splitType={splitType}
              participants={participants}
              selectedParticipants={selectedParticipants}
              selectedPayer={selectedPayer}
              participantName={participantName}
              onOpenParticipants={handleOpenParticipantSheet}
              onOpenPayer={handleOpenPayerSheet}
              dateFieldRef={dateFieldRef}
              onOpenDatePicker={handleOpenDatePicker}
              paidDate={paidDate}
              showRequiredErrors={shouldShowRequiredErrors}
              participantFieldRef={participantFieldRef}
              payerFieldRef={payerFieldRef}
            />
            <View ref={rateFieldRef} collapsable={false}>
              <ExpenseExchangeRateField
                {...rateField}
                currency={currency}
                rateError={
                  rateError ||
                  (shouldShowRequiredErrors &&
                  !isRateFetching &&
                  !exchangeRate.trim()
                    ? '환율을 입력해주세요.'
                    : undefined)
                }
                tripId={tripId}
                onFocusExchangeRate={handleRateFocus}
                onBlurExchangeRate={handleRateBlur}
                onPressMyRate={handleOpenRateSelect}
              />
            </View>
          </View>
          <View className="min-h-30 flex-1" />
          <Button
            label="다음"
            variant={isValid ? 'primary' : 'secondary'}
            onPress={handleReview}
          />
        </Animated.ScrollView>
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
      <ImageSourceDialog {...scan.scanDialog} />
      <CameraPermissionDialog {...scan.permissionDialog} />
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
          variant={toastVariant}
          onDismiss={handleDismissToast}
        />
      ) : null}
    </SafeAreaView>
  );

  return (
    <ExpenseCreateViewsContext.Provider
      value={{
        form: formScreen,
        review: reviewScreen,
        rateSelect: rateSelectScreen,
      }}
    >
      {children}
    </ExpenseCreateViewsContext.Provider>
  );
}
