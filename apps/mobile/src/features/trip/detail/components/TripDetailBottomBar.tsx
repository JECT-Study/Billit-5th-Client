import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TripAddExpenseMenu } from '@/features/trip/detail/components/TripAddExpenseMenu';
import { Button } from '@/shared/ui/Button';
import { GradientBackground } from '@/shared/ui/GradientBackground';
import { COLORS } from '@/theme/theme.generated';

const FADE_HEIGHT = 40;
const BUTTON_HEIGHT = 56;
const BOTTOM_GAP = 8;
const MENU_GAP = 8;

export const TRIP_DETAIL_BOTTOM_BAR_HEIGHT =
  FADE_HEIGHT + BUTTON_HEIGHT + BOTTOM_GAP;

type TripDetailBottomBarProps = {
  isSettlementVisible: boolean;
  onPressSettlement: () => void;
  onPressManualExpense: () => void;
  onPressReceiptExpense: () => void;
};

export function TripDetailBottomBar({
  isSettlementVisible,
  onPressSettlement,
  onPressManualExpense,
  onPressReceiptExpense,
}: TripDetailBottomBarProps) {
  const insets = useSafeAreaInsets();
  const [isAddExpenseMenuOpen, setIsAddExpenseMenuOpen] = useState(false);

  function handlePressSettlement() {
    onPressSettlement();
  }

  function handlePressAddExpense() {
    setIsAddExpenseMenuOpen((current) => !current);
  }

  function handleCloseAddExpenseMenu() {
    setIsAddExpenseMenuOpen(false);
  }

  function handlePressManualExpense() {
    setIsAddExpenseMenuOpen(false);
    onPressManualExpense();
  }

  function handlePressReceiptExpense() {
    setIsAddExpenseMenuOpen(false);
    onPressReceiptExpense();
  }

  return (
    <View
      pointerEvents="box-none"
      className={`absolute inset-x-0 bottom-0 justify-end ${isAddExpenseMenuOpen ? 'top-0' : ''}`}
    >
      {isAddExpenseMenuOpen ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="지출 추가 메뉴 닫기"
          onPress={handleCloseAddExpenseMenu}
          className="absolute inset-0"
        />
      ) : null}
      <View pointerEvents="none" style={{ height: FADE_HEIGHT }}>
        <GradientBackground
          startColor={COLORS.white}
          startOpacity={0}
          endColor={COLORS.white}
        />
      </View>
      <View
        className="flex-row gap-12 bg-white px-24"
        style={{ paddingBottom: insets.bottom + BOTTOM_GAP }}
      >
        {/* 버튼에 flex-1을 직접 주면 버튼 안쪽 여백만큼 더 넓어져서, 두 버튼 모두 같은 감싸개에 넣는다. */}
        {isSettlementVisible ? (
          <View className="flex-1">
            <Button
              label="정산하기"
              variant="blue"
              onPress={handlePressSettlement}
            />
          </View>
        ) : null}
        <View className="flex-1">
          {isAddExpenseMenuOpen ? (
            <View
              className="absolute right-0"
              style={{
                bottom: BUTTON_HEIGHT + MENU_GAP,
                left: isSettlementVisible ? undefined : 0,
              }}
            >
              <TripAddExpenseMenu
                isFullWidth={!isSettlementVisible}
                onPressManualExpense={handlePressManualExpense}
                onPressReceiptExpense={handlePressReceiptExpense}
              />
            </View>
          ) : null}
          <Button label="지출 추가하기" onPress={handlePressAddExpense} />
        </View>
      </View>
    </View>
  );
}
