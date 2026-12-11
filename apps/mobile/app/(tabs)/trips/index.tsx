import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { TripScreen } from '@/features/trip';

function openParticipantSheet(tripId: string) {
  router.push({ pathname: '/trips/[tripId]/participants', params: { tripId } });
}

export default function TripRoute() {
  const { openTripId } = useLocalSearchParams<{ openTripId?: string }>();

  useEffect(() => {
    // 여행 생성 완료 화면에서 넘어오면 참여 현황을 바로 띄운다.
    if (!openTripId) return;
    router.setParams({ openTripId: undefined });
    openParticipantSheet(openTripId);
  }, [openTripId]);

  function handleOpenParticipantSheet(tripId: string) {
    openParticipantSheet(tripId);
  }

  return <TripScreen onOpenParticipantSheet={handleOpenParticipantSheet} />;
}
