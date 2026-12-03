import { useLocalSearchParams } from 'expo-router';

import { ExchangeRateDetailScreen } from '@/features/exchangeRate';

export default function ExchangeRateDetailRoute() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  if (!tripId) return null;
  return <ExchangeRateDetailScreen tripId={tripId} />;
}
