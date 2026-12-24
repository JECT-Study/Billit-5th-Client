import { useLocalSearchParams, useNavigation } from 'expo-router';

import {
  getExpenseResultToastMessage,
  getSettlementResultToastMessage,
  TripDetailScreen,
} from '@/features/trip';

type ResultParams = {
  expenseAdded?: string;
  expenseEdited?: string;
  expenseDeleted?: string;
  settlementCanceled?: string;
};

export default function TripDetailRoute() {
  const { tripId, recordTab, settlementStatus, ...resultParams } =
    useLocalSearchParams<
      {
        tripId?: string;
        recordTab?: string;
        settlementStatus?: string;
      } & ResultParams
    >();
  const navigation = useNavigation<{
    setParams: (params: ResultParams) => void;
  }>();
  function handleDismissToast() {
    navigation.setParams({
      expenseAdded: undefined,
      expenseEdited: undefined,
      expenseDeleted: undefined,
      settlementCanceled: undefined,
    });
  }
  return (
    <TripDetailScreen
      tripId={tripId}
      recordParams={{ recordTab, settlementStatus }}
      resultToastMessage={
        getExpenseResultToastMessage(resultParams) ??
        getSettlementResultToastMessage(resultParams)
      }
      onDismissResultToast={handleDismissToast}
    />
  );
}
