import { router, useNavigation } from 'expo-router';
import { createContext, useContext, useEffect, type ReactNode } from 'react';

import { ExchangeRateSelectScreen } from '@/features/exchangeRate';
import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';
import { startExpenseTracking } from '@/features/expense/creation/expenseTracking';
import { useExpenseExchangeRate } from '@/features/expense/creation/hooks/useExpenseExchangeRate';
import { ReceiptReadingOverlay } from '@/features/expense/creation/components/ReceiptReadingOverlay';
import { useExpenseReceipt } from '@/features/expense/creation/hooks/useExpenseReceipt';
import { ReceiptConsentDialog } from '@/features/expense/receipt/components/ReceiptConsentDialog';
import { useExpenseReview } from '@/features/expense/creation/hooks/useExpenseReview';
import { ExpenseReviewScreen } from '@/features/expense/creation/screens/ExpenseReviewScreen';
import { toPaymentMethod } from '@/features/expense/shared/services/expenseCreationRequest';
import { ExpenseForm } from '@/features/expense/shared/components/ExpenseForm';
import { getExpenseFormResult } from '@/features/expense/shared/expenseFormResult';
import { useExpenseFormFields } from '@/features/expense/shared/hooks/useExpenseFormFields';
import { useExpenseFormToast } from '@/features/expense/shared/hooks/useExpenseFormToast';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import { CameraPermissionDialog } from '@/shared/ui/CameraPermissionDialog';
import { CameraFillIcon } from '@/shared/ui/icons';
import { ImageSourceDialog } from '@/shared/ui/ImageSourceDialog';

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
  const { data: trip } = useTripQuery(tripId);
  const fields = useExpenseFormFields(trip);
  const { participantForm, itemForm, splitType, name, currency, paidDate } =
    fields;
  const { currentMemberId, participants, selectedPayer, effectivePayerId } =
    participantForm;
  const toast = useExpenseFormToast();
  const { review, openReview } = useExpenseReview();
  const isPayerMe =
    selectedPayer?.memberId != null &&
    selectedPayer.memberId === currentMemberId;
  const { selectPersonalRate, isRateFetching, ...rateField } =
    useExpenseExchangeRate(tripId, {
      currency,
      paidDate,
      isPayerMe,
      exchangeMethod: toPaymentMethod(fields.payment),
    });
  const { exchangeRate, referenceRate } = rateField;
  const result = getExpenseFormResult({
    tripId,
    tripStatus: trip?.status,
    splitType,
    currency,
    name,
    amount: fields.amount,
    discount: fields.discount,
    exchangeRate,
    isRateFetching,
    participants,
    selectedParticipants: participantForm.selectedParticipants,
    items: itemForm.items,
    itemParticipants: itemForm.itemParticipants,
    payerId: effectivePayerId,
  });
  useEffect(() => {
    startExpenseTracking(
      initialReceiptResult ? 'quick' : initialReceiptUri ? 'receipt' : 'manual',
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const receipt = useExpenseReceipt({
    tripId,
    initialReceiptUri,
    initialReceiptResult,
    fields,
    toast,
  });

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

  function handlePressBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/trips');
  }

  function handleReview() {
    const { paidAmount, discountAmount, rate } = result.validation;
    const { itemResult } = result;
    if (
      !tripId ||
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
      payment: fields.payment,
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
        participantIds: participantForm.selectedParticipants,
      });
    } else if (itemResult?.valid) {
      openReview({ ...common, splitType, itemResult });
    } else return;
    router.push({
      pathname: '/trips/[tripId]/expenses/new/review',
      params: { tripId },
    });
  }

  function handleOpenScanDialog() {
    if (receipt.isReading) return;
    receipt.openScan();
  }

  function handleReceiptConsentError(message: string) {
    toast.show(message);
  }

  function handleReviewRejected(message: string) {
    toast.show(message);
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
    <ExpenseForm
      title="지출 추가하기"
      tripId={tripId}
      fields={fields}
      result={result}
      rateField={rateField}
      isRateFetching={isRateFetching}
      toast={toast}
      submitLabel="다음"
      receiptAppliedCount={receipt.appliedCount}
      headerAction={{
        accessibilityLabel: '영수증으로 입력하기',
        icon: <CameraFillIcon />,
        isDisabled: receipt.isReading,
        onPress: handleOpenScanDialog,
      }}
      overlay={
        <>
          <ImageSourceDialog {...receipt.scan.scanDialog} />
          <CameraPermissionDialog {...receipt.scan.permissionDialog} />
          <ReceiptConsentDialog
            {...receipt.consentDialog}
            onError={handleReceiptConsentError}
          />
          {receipt.isRecognizing ? <ReceiptReadingOverlay /> : null}
        </>
      }
      onPressBack={handlePressBack}
      onPressMyRate={handleOpenRateSelect}
      onSubmit={handleReview}
    />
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
