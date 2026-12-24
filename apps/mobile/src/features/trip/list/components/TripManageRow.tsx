import { Pressable, View } from 'react-native';

import { formatTripDateRange } from '@/features/trip/list/tripListDisplay';
import type { TripListItem } from '@/features/trip/list/tripListSchema';
import { TrashFillIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type TripManageRowProps = {
  trip: TripListItem;
  onPressRemove: (trip: TripListItem) => void;
  isRemoveDisabled?: boolean;
};

export function TripManageRow({
  trip,
  onPressRemove,
  isRemoveDisabled = false,
}: TripManageRowProps) {
  const removeLabel =
    trip.myRole === 'ADMIN' ? `${trip.name} 삭제` : `${trip.name} 나가기`;

  function handlePressRemove() {
    onPressRemove(trip);
  }

  return (
    <View className="border-default pr-18 flex-row items-center justify-between border-b py-12 pl-6">
      <View className="flex-1 pr-12">
        <Text numberOfLines={1} className="text-gray-8 text-body-2 font-medium">
          {trip.name}
        </Text>
        <Text className="text-gray-6 text-caption-2 font-normal">
          {formatTripDateRange(trip.startDate, trip.endDate)}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={removeLabel}
        accessibilityState={{ disabled: isRemoveDisabled }}
        disabled={isRemoveDisabled}
        hitSlop={10}
        onPress={handlePressRemove}
        className={isRemoveDisabled ? 'opacity-50' : undefined}
      >
        <TrashFillIcon color={COLORS['red-alert-dark']} />
      </Pressable>
    </View>
  );
}
