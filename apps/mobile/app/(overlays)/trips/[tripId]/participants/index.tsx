import { useLocalSearchParams } from 'expo-router';

import { TripParticipantSheet } from '@/features/trip/participants/components/TripParticipantSheet';

export default function TripParticipantsRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  return <TripParticipantSheet tripId={tripId} />;
}
