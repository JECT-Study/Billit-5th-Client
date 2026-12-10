import { useLocalSearchParams } from 'expo-router';

import { ExchangeRateCreateScreen } from '@/features/exchangeRate';

export default function ExchangeRateCreateRoute() {
  const { tripId, currency } = useLocalSearchParams<{
    tripId?: string;
    currency?: string;
  }>();
  if (!tripId) return null;
  return (
    <ExchangeRateCreateScreen tripId={tripId} defaultCurrency={currency} />
  );
}
