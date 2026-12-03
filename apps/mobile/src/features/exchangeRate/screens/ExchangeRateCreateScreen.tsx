import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { ExchangeRateAmountInput } from '@/features/exchangeRate/components/ExchangeRateAmountInput';
import { calculateExchangeRate } from '@/features/exchangeRate/exchangeRateCalculation';
import { formatRateAmount } from '@/features/exchangeRate/exchangeRateDisplay';
import {
  exchangeRateCurrencySchema,
  exchangeRateFormSchema,
  type ExchangeMethod,
  type ExchangeRateCurrency,
  type ExchangeRateForm,
} from '@/features/exchangeRate/exchangeRateSchema';
import {
  getCreateExchangeRateErrorMessage,
  useCreateExchangeRateMutation,
} from '@/features/exchangeRate/hooks/useCreateExchangeRateMutation';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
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

type ExchangeRateCreateScreenProps = {
  tripId: string;
  defaultCurrency?: string;
};

const EXCHANGE_METHOD_OPTIONS: { value: ExchangeMethod; label: string }[] = [
  { value: 'CASH', label: '현금' },
  { value: 'TRAVEL_CARD', label: '트래블카드' },
];

const CURRENCY_MENU_OPTIONS = exchangeRateCurrencySchema.options.map(
  (code) => ({ value: code, label: code }),
);

function handlePressBack() {
  router.back();
}

function isExchangeRateCurrency(value: string): value is ExchangeRateCurrency {
  return exchangeRateCurrencySchema.safeParse(value).success;
}

export function ExchangeRateCreateScreen({
  tripId,
  defaultCurrency,
}: ExchangeRateCreateScreenProps) {
  const tripQuery = useTripQuery(tripId);
  const baseCurrency = tripQuery.data?.baseCurrency;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader
        title="여행방 환율 등록"
        onPressBack={handlePressBack}
      />
      {tripQuery.isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={COLORS['action-primary-background']} />
        </View>
      ) : (
        <ExchangeRateCreateForm
          tripId={tripId}
          defaultCurrency={
            [defaultCurrency, baseCurrency].find(
              (code): code is ExchangeRateCurrency =>
                code !== undefined && isExchangeRateCurrency(code),
            ) ?? 'USD'
          }
        />
      )}
    </SafeAreaView>
  );
}

function ExchangeRateCreateForm({
  tripId,
  defaultCurrency,
}: {
  tripId: string;
  defaultCurrency: ExchangeRateCurrency;
}) {
  const insets = useSafeAreaInsets();
  const createMutation = useCreateExchangeRateMutation(tripId);
  const dateFieldRef = useRef<View>(null);
  const [dateAnchor, setDateAnchor] = useState<PopoverAnchor | null>(null);
  const [isCurrencyMenuOpen, setIsCurrencyMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ sequence: number; message: string }>();
  const { control, handleSubmit, setValue, formState } =
    useForm<ExchangeRateForm>({
      resolver: zodResolver(exchangeRateFormSchema),
      mode: 'onChange',
      defaultValues: {
        currency: defaultCurrency,
        exchangeMethod: 'CASH',
        exchangeDate: toDateString(new Date()),
        foreignAmount: '',
        krwAmount: '',
      },
    });
  const [currency, exchangeMethod, exchangeDate, foreignAmount, krwAmount] =
    useWatch({
      control,
      name: [
        'currency',
        'exchangeMethod',
        'exchangeDate',
        'foreignAmount',
        'krwAmount',
      ],
    });
  const calculatedRate = calculateExchangeRate(krwAmount, foreignAmount);
  const hasInvalidAmounts =
    foreignAmount !== '' && krwAmount !== '' && calculatedRate === null;

  function handleOpenDatePicker() {
    dateFieldRef.current?.measureInWindow((_x, y, _width, height) => {
      setDateAnchor({ top: y, bottom: y + height });
    });
  }

  function handleSelectDate(date: string) {
    if (date > toDateString(new Date())) return;
    setValue('exchangeDate', date, { shouldValidate: true });
    setDateAnchor(null);
  }

  function handleCloseDatePicker() {
    setDateAnchor(null);
  }

  function handleToggleCurrencyMenu() {
    setIsCurrencyMenuOpen((isOpen) => !isOpen);
  }

  function handleSelectCurrency(value: string) {
    if (!isExchangeRateCurrency(value)) return;
    setValue('currency', value, { shouldValidate: true });
    setIsCurrencyMenuOpen(false);
  }

  function handleDismissToast() {
    setToast(undefined);
  }

  function submit(values: ExchangeRateForm) {
    const rate = calculateExchangeRate(values.krwAmount, values.foreignAmount);
    if (rate === null || createMutation.isPending) return;
    createMutation.mutate(
      {
        currency: values.currency,
        rate,
        exchangeMethod: values.exchangeMethod,
        exchangeDate: values.exchangeDate,
      },
      {
        onSuccess: () => router.back(),
        onError: (error) =>
          setToast((current) => ({
            sequence: (current?.sequence ?? 0) + 1,
            message: getCreateExchangeRateErrorMessage(error),
          })),
      },
    );
  }

  function handlePressSubmit() {
    void handleSubmit(submit)();
  }

  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-[22px] px-24 pt-[46px]"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View className="gap-10">
          <Text className="text-label-1 text-secondary font-medium">
            환전 일시
          </Text>
          <View ref={dateFieldRef} collapsable={false}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="환전 일시 선택"
              onPress={handleOpenDatePicker}
              className="rounded-8 border-gray-2 px-18 flex-row items-center justify-between border py-12"
            >
              <View className="flex-row items-center gap-6">
                <CalendarIcon color={COLORS['gray-6']} />
                <Text className="text-label-1 text-strong font-medium">
                  {exchangeDate.replaceAll('-', '.')}
                </Text>
              </View>
              <CaretDownSmIcon color={COLORS['gray-6']} />
            </Pressable>
          </View>
        </View>

        <View className="gap-14">
          <Text className="text-label-1 text-secondary font-medium">
            환전 수단
          </Text>
          <View className="flex-row gap-[9px]">
            {EXCHANGE_METHOD_OPTIONS.map((option) => {
              const isSelected = exchangeMethod === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() =>
                    setValue('exchangeMethod', option.value, {
                      shouldValidate: true,
                    })
                  }
                  className={`rounded-8 h-[46px] flex-1 items-center justify-center ${isSelected ? 'bg-sky-40' : 'border-gray-2 border bg-white'}`}
                >
                  <Text
                    className={`text-body-2 font-medium ${isSelected ? 'text-white' : 'text-secondary'}`}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-14" style={{ zIndex: 1 }}>
          <View className="flex-row items-center justify-between gap-8">
            <Text className="text-label-1 text-secondary font-medium">
              환전 환율
            </Text>
            <Text className="text-caption-1 text-muted shrink text-right font-semibold">
              {calculatedRate
                ? `1 ${currency} = ${formatRateAmount(calculatedRate)} KRW · 사용자 등록 기준`
                : '사용자 등록 기준'}
            </Text>
          </View>
          <View className="flex-row items-center gap-12">
            <View className="flex-1 flex-row items-center gap-[1px]">
              <CurrencyFlag currency={currency} />
              <ExchangeRateAmountInput
                control={control}
                name="foreignAmount"
                accessibilityLabel={`${currency} 금액`}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="환전 통화 선택"
                accessibilityState={{ expanded: isCurrencyMenuOpen }}
                onPress={handleToggleCurrencyMenu}
                hitSlop={8}
                className="flex-row items-center"
              >
                <Text className="text-caption-2 font-medium text-black">
                  {currency}
                </Text>
                <CaretDownSmIcon size={16} color={COLORS['gray-6']} />
              </Pressable>
            </View>
            <Text className="text-body-2 font-medium text-black">=</Text>
            <View className="flex-1 flex-row items-center gap-[1px]">
              <CurrencyFlag currency="KRW" />
              <ExchangeRateAmountInput
                control={control}
                name="krwAmount"
                accessibilityLabel="원화 금액"
              />
              <Text className="text-caption-2 font-medium text-black">KRW</Text>
            </View>
          </View>
          {isCurrencyMenuOpen ? (
            <View
              className="absolute left-0 top-[90px] w-[120px]"
              style={{ zIndex: 2 }}
            >
              <DropdownMenu
                options={CURRENCY_MENU_OPTIONS}
                selectedValue={currency}
                onSelect={handleSelectCurrency}
              />
            </View>
          ) : null}
          {hasInvalidAmounts ? (
            <Text className="text-caption-1 text-red-alert-dark">
              금액은 소수점 둘째 자리까지, 환율이 0보다 크게 입력해주세요.
            </Text>
          ) : null}
        </View>
      </ScrollView>

      <View
        className="px-24 pt-8"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <Button
          label="새 환율 등록하기"
          variant={formState.isValid ? 'primary' : 'secondary'}
          isDisabled={createMutation.isPending}
          onPress={handlePressSubmit}
        />
      </View>

      {dateAnchor ? (
        <DatePicker
          value={exchangeDate}
          maximumDate={toDateString(new Date())}
          anchor={dateAnchor}
          onSelect={handleSelectDate}
          onClose={handleCloseDatePicker}
        />
      ) : null}

      {toast ? (
        <Toast
          key={toast.sequence}
          message={toast.message}
          onDismiss={handleDismissToast}
        />
      ) : null}
    </>
  );
}
