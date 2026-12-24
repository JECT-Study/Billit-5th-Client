import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  type TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { ExpenseAmountField } from '@/features/expense/shared/components/ExpenseAmountField';
import { ExpenseByItemFields } from '@/features/expense/shared/components/ExpenseByItemFields';
import {
  ExpenseExchangeRateField,
  type ExpenseExchangeRateFieldProps,
} from '@/features/expense/shared/components/ExpenseExchangeRateField';
import { ExpenseFormSheets } from '@/features/expense/shared/components/ExpenseFormSheets';
import { ExpenseNameField } from '@/features/expense/shared/components/ExpenseNameField';
import { ExpensePaymentFields } from '@/features/expense/shared/components/ExpensePaymentFields';
import { ExpenseSplitTypeTabs } from '@/features/expense/shared/components/ExpenseSplitTypeTabs';
import {
  getFirstExpenseErrorField,
  getItemScrollKey,
  type ExpenseFormField,
} from '@/features/expense/shared/expenseFormErrorField';
import {
  getExpenseFormInvalidMessage,
  type ExpenseFormResult,
} from '@/features/expense/shared/expenseFormResult';
import type {
  ExpenseFormFields,
  ExpenseSplitType,
} from '@/features/expense/shared/hooks/useExpenseFormFields';
import { useExpenseFormScroll } from '@/features/expense/shared/hooks/useExpenseFormScroll';
import { isDecimalPointPending } from '@/features/expense/shared/moneyInput';
import type { ExpenseFormToast } from '@/features/expense/shared/hooks/useExpenseFormToast';
import { CURRENCY_CODES, type Currency } from '@/shared/currency';
import { Button } from '@/shared/ui/Button';
import { DatePicker, toDateString } from '@/shared/ui/DatePicker';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import type { PopoverAnchor } from '@/shared/ui/popoverPosition';
import { Toast } from '@/shared/ui/Toast';

export type ExpenseFormRateField = Pick<
  ExpenseExchangeRateFieldProps,
  | 'exchangeRate'
  | 'referenceRate'
  | 'isFetching'
  | 'isError'
  | 'onChangeExchangeRate'
  | 'basisLabel'
  | 'notice'
>;

type ExpenseFormHeaderAction = {
  accessibilityLabel: string;
  icon: ReactNode;
  isDisabled?: boolean;
  onPress: () => void;
};

type ExpenseFormProps = {
  title: string;
  tripId: string | undefined;
  fields: ExpenseFormFields;
  result: ExpenseFormResult;
  rateField: ExpenseFormRateField;
  isRateFetching: boolean;
  toast: ExpenseFormToast;
  submitLabel: string;
  // 수정할 때는 분배 방식을 바꿀 수 없어 탭을 숨긴다.
  isSplitTypeLocked?: boolean;
  isSubmitDisabled?: boolean;
  // 영수증 인식 결과를 채운 횟수. 바뀌면 빈 필수 항목을 강조하고 그 위치로 스크롤한다.
  receiptAppliedCount?: number;
  headerAction?: ExpenseFormHeaderAction;
  // 화면마다 따로 띄우는 대화상자나 로딩 표시
  overlay?: ReactNode;
  onPressBack: () => void;
  onPressMyRate: () => void;
  // 입력값이 모두 올바를 때만 부른다.
  onSubmit: () => void;
};

/** 지출 등록과 수정이 같이 쓰는 입력 화면. */
export function ExpenseForm({
  title,
  tripId,
  fields,
  result,
  rateField,
  isRateFetching,
  toast,
  submitLabel,
  isSplitTypeLocked = false,
  isSubmitDisabled = false,
  receiptAppliedCount = 0,
  headerAction,
  overlay,
  onPressBack: handlePressBack,
  onPressMyRate: handlePressMyRate,
  onSubmit,
}: ExpenseFormProps) {
  const insets = useSafeAreaInsets();
  const {
    participantForm,
    itemForm,
    splitType,
    name,
    amount,
    discount,
    payment,
    paidDate,
    currency,
  } = fields;
  const isByItem = splitType === 'BY_ITEM';
  const {
    scrollRef,
    handleScroll,
    amountTranslateY,
    handleAmountLayout,
    handleDetailsLayout,
    handlePaymentDividerLayout,
    handleRateFocus,
    handleRateBlur,
    scrollToField,
  } = useExpenseFormScroll(isByItem);
  const { errors } = result;

  const amountInputRef = useRef<TextInput>(null);
  const dateFieldRef = useRef<View>(null);
  const nameFieldRef = useRef<View>(null);
  const amountFieldRef = useRef<View>(null);
  const discountFieldRef = useRef<View>(null);
  const participantFieldRef = useRef<View>(null);
  const payerFieldRef = useRef<View>(null);
  const rateFieldRef = useRef<View>(null);
  const itemErrorFieldRefs = useRef<Record<string, View | null>>({});
  const fieldRefs: Record<ExpenseFormField, { current: View | null }> = {
    name: nameFieldRef,
    amount: amountFieldRef,
    discount: discountFieldRef,
    participants: participantFieldRef,
    payer: payerFieldRef,
    rate: rateFieldRef,
  };

  const [hasPressedSubmit, setHasPressedSubmit] = useState(false);
  // 다음 버튼을 눌렀거나 영수증 인식 결과를 채운 뒤에는 빈 필수 항목을 빨갛게 표시한다.
  const shouldShowRequiredErrors = hasPressedSubmit || receiptAppliedCount > 0;
  const [selectionConfirmCount, setSelectionConfirmCount] = useState(0);
  const [isNameMenuOpen, setIsNameMenuOpen] = useState(false);
  const [isCurrencyMenuOpen, setIsCurrencyMenuOpen] = useState(false);
  const [dateAnchor, setDateAnchor] = useState<PopoverAnchor | null>(null);

  function closeInputOverlays() {
    Keyboard.dismiss();
    setIsNameMenuOpen(false);
    setIsCurrencyMenuOpen(false);
  }

  function handlePressHeaderAction() {
    if (!headerAction || headerAction.isDisabled) return;
    closeInputOverlays();
    headerAction.onPress();
  }

  function handleSelectSplitType(option: ExpenseSplitType) {
    closeInputOverlays();
    fields.setSplitType(option);
  }

  function handleTypeName(value: string) {
    fields.setName(value);
    setIsNameMenuOpen(false);
  }
  function handleSelectName(value: string) {
    fields.setName(value);
    setIsNameMenuOpen(false);
    Keyboard.dismiss();
  }
  function handleSubmitName() {
    setIsNameMenuOpen(false);
    amountInputRef.current?.focus();
  }
  function handleFocusName() {
    setIsCurrencyMenuOpen(false);
    setIsNameMenuOpen(true);
  }
  function handleBlurName() {
    setIsNameMenuOpen(false);
  }
  function handleToggleNameMenu() {
    setIsCurrencyMenuOpen(false);
    setIsNameMenuOpen((open) => !open);
  }

  function handleChangeAmount(value: string) {
    fields.setAmount(value);
  }
  function handleChangeDiscount(value: string) {
    fields.setDiscount(value);
  }
  function handleDismissToast() {
    toast.dismiss();
  }

  function handleFocusAmount() {
    setIsNameMenuOpen(false);
  }
  function handleToggleCurrencyMenu() {
    Keyboard.dismiss();
    setIsNameMenuOpen(false);
    setIsCurrencyMenuOpen((open) => !open);
  }
  function handleSelectCurrency(value: string) {
    if (CURRENCY_CODES.some((code) => code === value)) {
      fields.setCurrency(value as Currency);
      setIsCurrencyMenuOpen(false);
    }
  }

  function changePayment(option: string) {
    closeInputOverlays();
    fields.setPayment(option);
  }
  function handleOpenParticipants() {
    closeInputOverlays();
    participantForm.handleOpenParticipants();
  }
  function handleOpenPayer() {
    closeInputOverlays();
    participantForm.handleOpenPayer();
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
  function handleSelectDate(date: string) {
    if (date > toDateString(new Date())) return;
    fields.setPaidDate(date);
    setDateAnchor(null);
  }
  function handleCloseDatePicker() {
    setDateAnchor(null);
  }

  function handleItemErrorFieldRef(key: string, view: View | null) {
    itemErrorFieldRefs.current[key] = view;
  }

  // 화면 위에서부터 처음 만나는 잘못된 입력란으로 스크롤한다.
  function scrollToFirstError() {
    const errorField = getFirstExpenseErrorField({
      splitType,
      name,
      currency,
      items: itemForm.items,
      selectedParticipants: participantForm.selectedParticipants,
      hasPayer: Boolean(participantForm.selectedPayer),
      isRateFetching,
      result,
    });
    if (errorField)
      scrollToField(() =>
        errorField.kind === 'item'
          ? itemErrorFieldRefs.current[getItemScrollKey(errorField.key)]
          : fieldRefs[errorField.field].current,
      );
    return errorField;
  }

  function handleSubmit() {
    if (result.isValid) {
      onSubmit();
      return;
    }
    setHasPressedSubmit(true);
    scrollToFirstError();
    const message = getExpenseFormInvalidMessage(result);
    if (message) toast.show(message);
  }

  // 영수증 인식 후 정산 대상자처럼 채워지지 않은 필수 항목으로 바로 스크롤한다.
  useEffect(() => {
    if (!receiptAppliedCount || result.isValid) return;
    scrollToFirstError();
    // 인식 결과를 채운 직후 한 번만 실행한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receiptAppliedCount]);

  function handleConfirmSelection() {
    setSelectionConfirmCount((count) => count + 1);
  }

  // 빨간 표시가 켜진 뒤 시트에서 값을 고르면 다음 빈 필수 항목으로 스크롤한다.
  useEffect(() => {
    if (!selectionConfirmCount || !shouldShowRequiredErrors || result.isValid)
      return;
    scrollToFirstError();
    // 선택을 확인했을 때만 실행한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionConfirmCount]);

  const nameError =
    shouldShowRequiredErrors && !name.trim()
      ? '지출명을 입력해주세요.'
      : undefined;
  // 다음 버튼을 누르기 전에는 소수점까지만 입력한 값의 형식 오류를 보여주지 않는다.
  function hideWhileTypingDecimal(value: string, error: string | undefined) {
    return !shouldShowRequiredErrors && isDecimalPointPending(value)
      ? undefined
      : error;
  }
  const amountError =
    hideWhileTypingDecimal(amount, errors.amountError) ||
    errors.amountMismatchError ||
    (shouldShowRequiredErrors && !amount.trim()
      ? '총 금액을 입력해주세요.'
      : shouldShowRequiredErrors && !currency
        ? '통화를 선택해주세요.'
        : undefined);
  const rateError =
    hideWhileTypingDecimal(rateField.exchangeRate, errors.rateError) ||
    (shouldShowRequiredErrors &&
    !isRateFetching &&
    !rateField.exchangeRate.trim()
      ? '환율을 입력해주세요.'
      : undefined);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <NavigationHeader
          title={title}
          onPressBack={handlePressBack}
          right={
            headerAction ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={headerAction.accessibilityLabel}
                accessibilityState={{ disabled: headerAction.isDisabled }}
                disabled={headerAction.isDisabled}
                hitSlop={8}
                onPress={handlePressHeaderAction}
              >
                {headerAction.icon}
              </Pressable>
            ) : undefined
          }
        />
        <Animated.ScrollView
          ref={scrollRef}
          onScroll={handleScroll}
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
          {isSplitTypeLocked ? null : (
            <ExpenseSplitTypeTabs
              value={splitType}
              onChange={handleSelectSplitType}
            />
          )}
          <ExpenseNameField
            fieldRef={nameFieldRef}
            value={name}
            errorMessage={nameError}
            isMenuOpen={isNameMenuOpen}
            onChangeText={handleTypeName}
            onSelectOption={handleSelectName}
            onSubmitEditing={handleSubmitName}
            onFocus={handleFocusName}
            onBlur={handleBlurName}
            onToggleMenu={handleToggleNameMenu}
          />
          <ExpenseAmountField
            fieldRef={amountFieldRef}
            inputRef={amountInputRef}
            translateY={amountTranslateY}
            value={amount}
            currency={currency}
            errorMessage={amountError}
            showErrorIcon={Boolean(
              errors.amountMismatchError && !errors.amountError,
            )}
            isCurrencyError={shouldShowRequiredErrors && !currency}
            isCurrencyMenuOpen={isCurrencyMenuOpen}
            onLayout={handleAmountLayout}
            onChangeText={handleChangeAmount}
            onFocus={handleFocusAmount}
            onToggleCurrencyMenu={handleToggleCurrencyMenu}
            onSelectCurrency={handleSelectCurrency}
          />
          <View className="gap-24" onLayout={handleDetailsLayout}>
            {isByItem ? (
              <ExpenseByItemFields
                itemForm={itemForm}
                itemResult={result.itemResult}
                participants={participantForm.participants}
                currency={currency}
                getName={participantForm.participantName}
                showRequiredErrors={shouldShowRequiredErrors}
                scrollRef={scrollRef}
                discountFieldRef={discountFieldRef}
                discount={discount}
                discountError={hideWhileTypingDecimal(
                  discount,
                  errors.discountError,
                )}
                difference={errors.difference}
                onChangeDiscount={handleChangeDiscount}
                onErrorFieldRef={handleItemErrorFieldRef}
                onPaymentDividerLayout={handlePaymentDividerLayout}
              />
            ) : null}
            <ExpensePaymentFields
              payment={payment}
              setPayment={changePayment}
              splitType={splitType}
              participants={participantForm.participants}
              selectedParticipants={participantForm.selectedParticipants}
              selectedPayer={participantForm.selectedPayer}
              participantName={participantForm.participantName}
              onOpenParticipants={handleOpenParticipants}
              onOpenPayer={handleOpenPayer}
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
                tripId={tripId}
                rateError={rateError}
                onFocusExchangeRate={handleRateFocus}
                onBlurExchangeRate={handleRateBlur}
                onPressMyRate={handlePressMyRate}
              />
            </View>
          </View>
          <View className="min-h-30 flex-1" />
          <Button
            label={submitLabel}
            variant={result.isValid ? 'primary' : 'secondary'}
            isDisabled={isSubmitDisabled}
            onPress={handleSubmit}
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
      {overlay}
      <ExpenseFormSheets
        participantForm={participantForm}
        itemForm={itemForm}
        onConfirmSelection={handleConfirmSelection}
      />
      {toast.sequence > 0 ? (
        <Toast
          key={toast.sequence}
          message={toast.message}
          variant={toast.variant}
          onDismiss={handleDismissToast}
        />
      ) : null}
    </SafeAreaView>
  );
}
