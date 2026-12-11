import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import Won from '@/assets/icons/settlement-method-won.svg';
import SmallWon from '@/assets/icons/settlement-method-won-small.svg';
import Dollar from '@/assets/icons/settlement-method-dollar.svg';
import Yen from '@/assets/icons/settlement-method-yen.svg';
import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import {
  CURRENCY_NAMES,
  formatSettlementKrw,
} from '@/features/settlement/settlementPreviewDisplay';
import type { SettlementMethod } from '@/features/settlement/services/settlementApi';
import type { SettlementPreview } from '@/features/settlement/settlementSchema';
import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { CurrencyFlag } from '@/shared/ui/CurrencyFlag';
import { GradientText } from '@/shared/ui/GradientText';
import { CheckIcon, CloseMdIcon } from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Tooltip } from '@/shared/ui/Tooltip';
import { COLORS } from '@/theme/theme.generated';

type Props = {
  initialMethod?: SettlementMethod | null;
  totals: SettlementPreview['totals'] | null;
  busy: boolean;
  isLoadError: boolean;
  onRetry: () => void;
  onBack: () => void;
  onPreview: (method: SettlementMethod) => Promise<SettlementPreview | null>;
  onPreviewReady: (preview: SettlementPreview) => void;
};

function MethodArt({ unified }: { unified: boolean }) {
  if (unified)
    return (
      <View className="h-[42px] w-[76px] justify-center">
        <View className="bg-sky-30 rounded-6 h-[35px] w-[62px] p-4">
          <View className="bg-sky-20 rounded-6 flex-1 items-center justify-center">
            <Won />
          </View>
        </View>
      </View>
    );
  return (
    <View className="h-[42px] w-[76px] flex-row flex-wrap gap-[3px]">
      {[SmallWon, Dollar, Yen, Dollar].map((Icon, index) => (
        <View
          key={index}
          className="bg-sky-20 rounded-4 h-[19px] w-[33px] items-center justify-center"
        >
          <Icon />
        </View>
      ))}
    </View>
  );
}

export function SettlementMethodScreen({
  initialMethod,
  totals,
  busy,
  isLoadError,
  onRetry,
  onBack,
  onPreview,
  onPreviewReady,
}: Props) {
  const [method, setMethod] = useState<SettlementMethod | null>(
    initialMethod ?? null,
  );
  const [isSheetOpen, setSheetOpen] = useState(false);
  const { height } = useWindowDimensions();
  const isReducedMotion = useReducedMotion();
  const [sheetOffset] = useState(() => new Animated.Value(height));
  const closing = useRef(false);
  const pendingDismiss = useRef<(() => void) | null>(null);

  useEffect(() => () => sheetOffset.stopAnimation(), [sheetOffset]);

  function handleSheetShow() {
    Animated.timing(sheetOffset, {
      toValue: 0,
      duration: isReducedMotion ? 0 : 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }

  function handleSheetDismiss() {
    const callback = pendingDismiss.current;
    pendingDismiss.current = null;
    closing.current = false;
    callback?.();
  }

  function closeSheet(afterDismiss?: () => void) {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(sheetOffset, {
      toValue: height,
      duration: isReducedMotion ? 0 : 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;
      pendingDismiss.current = afterDismiss ?? null;
      setSheetOpen(false);
      if (Platform.OS !== 'ios') requestAnimationFrame(handleSheetDismiss);
    });
  }

  async function handleStartPreview() {
    if (!method || busy || closing.current) return;
    const result = await onPreview(method);
    closeSheet(result ? () => onPreviewReady(result) : undefined);
  }
  const options = [
    {
      value: 'KRW_UNIFIED' as const,
      title: '원화로 통합 정산',
      description: '모든 결제 금액을 원화로 환산해 정산해요.',
      points: [
        '송금 횟수 최소화',
        '국내 계좌로 간편 송금',
        '각 결제 내역의 환율 적용',
      ],
    },
    {
      value: 'BY_CURRENCY' as const,
      title: '결제 통화별 정산',
      description: '달러, 엔화, 원화 등을 각각 정산해요.',
      points: [
        '실제 결제한 통화 그대로 정산',
        '외화 계좌로 간편 송금',
        '각 결제 내역의 환율 적용',
      ],
    },
  ];
  const handleBack = onBack;
  const handleRetry = onRetry;
  return (
    <SafeAreaView edges={['top', 'bottom']} className="bg-gray-1 flex-1">
      <NavigationHeader title="정산하기" onPressBack={handleBack} />
      <ScrollView
        contentContainerClassName="px-24 pt-32 pb-24"
        className="flex-1"
      >
        <GradientText
          text="정산할 방식을 선택해주세요"
          size="heading-1"
          family="suit-semibold"
          className="text-heading-1 font-semibold"
          startColor={COLORS['gray-8']}
          endColor={COLORS['teal-gradient-end']}
        />
        <View className="mt-32 gap-12">
          {options.map((option) => {
            const isSelected = method === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                onPress={() =>
                  setMethod((current) =>
                    current === option.value ? null : option.value,
                  )
                }
                className={`rounded-12 py-18 gap-10 border bg-white px-20 ${isSelected ? 'border-sky-30' : 'border-gray-2'}`}
              >
                {option.value === 'KRW_UNIFIED' ? (
                  <View className="absolute -top-10 right-0 z-10 w-[76px]">
                    <Tooltip label="추천" />
                  </View>
                ) : null}
                <View className="flex-row items-center justify-between">
                  <MethodArt unified={option.value === 'KRW_UNIFIED'} />
                  <Checkbox isChecked={isSelected} />
                </View>
                <Text className="text-headline-1 font-semibold text-black">
                  {option.title}
                </Text>
                <Text className="text-label-1 text-secondary font-semibold">
                  {option.description}
                </Text>
                {option.points.map((point) => (
                  <View key={point} className="flex-row items-center gap-10">
                    <CheckIcon color={COLORS['gray-4']} />
                    <Text className="text-caption-1 text-gray-4 font-semibold">
                      {point}
                    </Text>
                  </View>
                ))}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View className="px-24 pb-16">
        {!totals ? (
          <View className="mb-12 flex-row items-center justify-center gap-8">
            {isLoadError ? (
              <>
                <Text className="text-caption-1 text-secondary">
                  정산 정보를 불러오지 못했어요.
                </Text>
                <Button
                  label="다시 시도"
                  variant="inline"
                  onPress={handleRetry}
                />
              </>
            ) : (
              <>
                <ActivityIndicator size="small" color={COLORS['gray-5']} />
                <Text className="text-caption-1 text-secondary">
                  정산 정보를 불러오고 있어요.
                </Text>
              </>
            )}
          </View>
        ) : null}
        <Button
          label="다음"
          isDisabled={!method || !totals || busy}
          onPress={() => {
            sheetOffset.setValue(height);
            setSheetOpen(true);
          }}
        />
      </View>
      <Modal
        visible={isSheetOpen}
        transparent
        animationType="none"
        onShow={handleSheetShow}
        onDismiss={handleSheetDismiss}
        onRequestClose={() => {
          if (!busy) closeSheet();
        }}
      >
        <View className="flex-1 justify-end bg-black/30">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="바텀시트 닫기"
            disabled={busy}
            onPress={() => closeSheet()}
            className="absolute inset-0"
          />
          <Animated.View
            className="rounded-t-24 pt-30 bg-white px-28 pb-32"
            style={{ transform: [{ translateY: sheetOffset }] }}
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-heading-1 font-semibold text-black">
                확인해주세요
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="닫기"
                disabled={busy}
                onPress={() => closeSheet()}
              >
                <CloseMdIcon />
              </Pressable>
            </View>
            <View className="mt-24 flex-row px-6">
              <Text className="text-label-1 text-gray-4 flex-1 font-semibold">
                결제
              </Text>
              <Text className="text-label-1 text-gray-4 flex-1 pl-10 font-semibold">
                정산
              </Text>
            </View>
            <ScrollView
              className="max-h-[400px]"
              contentContainerClassName="gap-6 px-6"
              showsVerticalScrollIndicator={false}
            >
              {totals?.map((total) => (
                <View key={total.currency} className="flex-row items-center">
                  <View className="flex-1 gap-6 py-12 pr-6">
                    <View className="flex-row items-center gap-6">
                      <CurrencyFlag currency={total.currency} />
                      <Text className="text-body-2 text-secondary shrink font-medium">
                        {total.currency} ({CURRENCY_NAMES[total.currency]})
                      </Text>
                      <Text className="text-body-2 text-sky-70 font-semibold">
                        {total.expenseCount}건
                      </Text>
                    </View>
                    <Text className="text-caption-1 font-semibold text-black">
                      {total.currency === 'KRW'
                        ? formatSettlementKrw(total.amount)
                        : `${formatExpenseAmount(total.amount, total.currency)} (${formatSettlementKrw(total.amountKrw)})`}
                    </Text>
                  </View>
                  <View
                    style={{
                      width: 1,
                      height: 60,
                      flexShrink: 0,
                      backgroundColor: COLORS['gray-3'],
                    }}
                  />
                  <View className="flex-1 gap-6 py-12 pl-10">
                    <View className="flex-row items-center gap-6">
                      <CurrencyFlag
                        currency={
                          method === 'KRW_UNIFIED' ? 'KRW' : total.currency
                        }
                      />
                      <Text className="text-body-2 text-sky-60 shrink font-medium">
                        {method === 'KRW_UNIFIED'
                          ? 'KRW (원화)'
                          : `${total.currency} (${CURRENCY_NAMES[total.currency]})`}
                      </Text>
                    </View>
                    <View className="h-16" />
                  </View>
                </View>
              ))}
            </ScrollView>
            <View className="pt-18">
              <Button
                label="확인 후 정산 시작"
                isDisabled={!method || busy}
                onPress={() => void handleStartPreview()}
              />
            </View>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
