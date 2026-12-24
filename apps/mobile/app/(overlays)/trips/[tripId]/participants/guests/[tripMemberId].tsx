import { useLocalSearchParams } from 'expo-router';

import { ParticipantEditorScreen } from '@/features/trip/participants/screens/ParticipantEditorScreen';

export default function ParticipantGuestEditRoute() {
  const { tripId, tripMemberId } = useLocalSearchParams<{
    tripId: string;
    tripMemberId: string;
  }>();
  return (
    <ParticipantEditorScreen tripId={tripId} tripMemberId={tripMemberId} />
  );
}
