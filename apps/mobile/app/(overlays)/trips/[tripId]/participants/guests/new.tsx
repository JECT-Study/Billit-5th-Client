import { useLocalSearchParams } from 'expo-router';

import { ParticipantEditorScreen } from '@/features/trip/participants/screens/ParticipantEditorScreen';

export default function ParticipantGuestCreateRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  return <ParticipantEditorScreen tripId={tripId} />;
}
