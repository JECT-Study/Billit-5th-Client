import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { ByCurrencySettlementPreview } from '@/features/settlement/components/ByCurrencySettlementPreview';
import { KrwSettlementPreview } from '@/features/settlement/components/KrwSettlementPreview';
import type { SettlementPreview } from '@/features/settlement/settlementSchema';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import { Button } from '@/shared/ui/Button';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { COLORS } from '@/theme/theme.generated';

type Props = {
  preview: SettlementPreview;
  trip: TripDetail;
  currentMemberId: string | null;
  isConfirming: boolean;
  isResultUncertain: boolean;
  onBack: () => void;
  onConfirm: () => void;
};

export function SettlementPreviewScreen({
  preview,
  trip,
  currentMemberId,
  isConfirming,
  isResultUncertain,
  onBack: handleBack,
  onConfirm: handleConfirm,
}: Props) {
  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader
        title="정산서 미리보기"
        onPressBack={handleBack}
        isBackDisabled={isConfirming || isResultUncertain}
      />
      {/* 하단 오버레이를 안전 영역 위에 두기 위해 한 번 감싼다 */}
      <View className="flex-1">
        <ScrollView className="flex-1" contentContainerClassName="pb-[126px]">
          {preview.settlementMethod === 'KRW_UNIFIED' ? (
            <KrwSettlementPreview
              preview={preview}
              trip={trip}
              currentMemberId={currentMemberId}
            />
          ) : (
            <ByCurrencySettlementPreview
              preview={preview}
              trip={trip}
              currentMemberId={currentMemberId}
            />
          )}
        </ScrollView>
        {/* Figma Overlay/Blur: 흰색 투명 → 65% 지점부터 흰색 */}
        <View
          pointerEvents="box-none"
          className="absolute bottom-0 left-0 right-0 h-[126px] justify-end px-24 pb-16"
        >
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient
                  id="settlementCtaOverlay"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <Stop offset="0" stopColor={COLORS.white} stopOpacity={0} />
                  <Stop
                    offset="0.6528"
                    stopColor={COLORS.white}
                    stopOpacity={1}
                  />
                </LinearGradient>
              </Defs>
              <Rect
                width="100%"
                height="100%"
                fill="url(#settlementCtaOverlay)"
              />
            </Svg>
          </View>
          <Button
            label={isResultUncertain ? '정산 결과 다시 확인' : '정산 확정하기'}
            isDisabled={isConfirming}
            onPress={handleConfirm}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
