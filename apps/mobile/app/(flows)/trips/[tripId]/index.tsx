import { useLocalSearchParams, useNavigation } from 'expo-router';

import {
  getExpenseResultToastMessage,
  TripDetailScreen,
} from '@/features/trip';

export default function TripDetailRoute() {
  const { tripId, expenseAdded, expenseDeleted } = useLocalSearchParams<{
    tripId?: string;
    expenseAdded?: string;
    expenseDeleted?: string;
  }>();
  const navigation = useNavigation<{
    setParams: (params: {
      expenseAdded?: string;
      expenseDeleted?: string;
    }) => void;
  }>();
  function handleDismissToast() {
    navigation.setParams({
      expenseAdded: undefined,
      expenseDeleted: undefined,
    });
  }
  return (
    <TripDetailScreen
      tripId={tripId}
      expenseToastMessage={getExpenseResultToastMessage({
        expenseAdded,
        expenseDeleted,
      })}
      onDismissExpenseToast={handleDismissToast}
    />
  );
}
