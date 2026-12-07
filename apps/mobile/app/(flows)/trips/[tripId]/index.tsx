import { useLocalSearchParams, useNavigation } from 'expo-router';

import {
  getExpenseResultToastMessage,
  TripDetailScreen,
} from '@/features/trip';

export default function TripDetailRoute() {
  const { tripId, expenseAdded, expenseEdited, expenseDeleted } =
    useLocalSearchParams<{
      tripId?: string;
      expenseAdded?: string;
      expenseEdited?: string;
      expenseDeleted?: string;
    }>();
  const navigation = useNavigation<{
    setParams: (params: {
      expenseAdded?: string;
      expenseEdited?: string;
      expenseDeleted?: string;
    }) => void;
  }>();
  function handleDismissToast() {
    navigation.setParams({
      expenseAdded: undefined,
      expenseEdited: undefined,
      expenseDeleted: undefined,
    });
  }
  return (
    <TripDetailScreen
      tripId={tripId}
      expenseToastMessage={getExpenseResultToastMessage({
        expenseAdded,
        expenseEdited,
        expenseDeleted,
      })}
      onDismissExpenseToast={handleDismissToast}
    />
  );
}
