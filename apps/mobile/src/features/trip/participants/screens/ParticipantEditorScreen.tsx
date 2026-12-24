import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useNavigation } from 'expo-router';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { ParticipantEditor } from '@/features/trip/participants/components/ParticipantEditor';
import { useParticipantEditor } from '@/features/trip/participants/hooks/useParticipantEditor';
import { canManageTripParticipants } from '@/features/trip/participants/tripParticipantPermissions';
import { getTrip } from '@/features/trip/services/tripApi';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { tripKeys } from '@/features/trip/tripKeys';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';

type Props = { tripId: string; tripMemberId?: string };

export function ParticipantEditorScreen({ tripId, tripMemberId }: Props) {
  const detail = useQuery({
    queryKey: tripKeys.detail(tripId),
    queryFn: () => getTrip(tripId),
  });
  const trip = detail.data;
  const participant = tripMemberId
    ? trip?.participants.find((item) => item.tripMemberId === tripMemberId)
    : undefined;
  const target = tripMemberId ? participant : 'new';
  const canManage = canManageTripParticipants(trip);
  const isMissing =
    detail.isError ||
    (!!trip && (!canManage || (!!tripMemberId && !participant)));

  const hasExited = useRef(false);

  function handleExit() {
    if (hasExited.current) return;
    hasExited.current = true;
    if (router.canGoBack()) router.back();
  }

  useEffect(() => {
    // 참여자가 삭제됐거나 권한이 없어지면 참여 현황으로 돌아간다.
    if (isMissing) handleExit();
  });

  if (!trip || !target || isMissing) {
    return <View className="bg-surface-subtle flex-1" />;
  }

  return (
    <ParticipantEditorContent
      key={tripMemberId ?? 'new'}
      tripId={tripId}
      target={target}
      canManage={canManage}
      onExit={handleExit}
    />
  );
}

function ParticipantEditorContent({
  tripId,
  target,
  canManage,
  onExit,
}: {
  tripId: string;
  target: Participant | 'new';
  canManage: boolean;
  onExit: () => void;
}) {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const allowExit = useRef(false);
  const editor = useParticipantEditor({
    tripId,
    target,
    canManage,
    refresh: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tripKeys.detail(tripId) }),
        queryClient.invalidateQueries({ queryKey: tripKeys.lists() }),
      ]);
    },
    onFinished: handleFinished,
  });
  const isLocked = editor.isBusy || editor.isDeleteDialogVisible;

  useEffect(
    () =>
      // Android 뒤로가기도 저장·삭제 중에는 화면을 닫지 않는다.
      navigation.addListener('beforeRemove', (event) => {
        if (isLocked && !allowExit.current) event.preventDefault();
      }),
    [isLocked, navigation],
  );

  function handleFinished() {
    allowExit.current = true;
    onExit();
  }

  function handleBack() {
    if (isLocked) return;
    onExit();
  }

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: !isLocked }} />
      <ParticipantEditor
        editing={target}
        nickname={editor.nickname}
        nicknameError={editor.nicknameError}
        isNicknameUnchanged={editor.isNicknameUnchanged}
        isBusy={editor.isBusy}
        isNicknameDuplicated={editor.isNicknameDuplicated}
        isNicknameRequired={editor.isNicknameRequired}
        message={editor.message}
        toast={editor.toast}
        onNicknameChange={editor.handleNicknameChange}
        onNicknameBlur={editor.handleNicknameBlur}
        onBack={handleBack}
        onDelete={editor.handleDelete}
        onSave={() => void editor.handleSave()}
        onDismissToast={editor.handleDismissToast}
      />
      <ConfirmDialog
        visible={editor.isDeleteDialogVisible}
        title={
          target !== 'new'
            ? `‘${target.tripNickname}’ 참여자를 삭제할까요?`
            : '이 참여자를 삭제할까요?'
        }
        description={'모든 정보가 영구적으로 삭제되며\n복원할 수 없습니다.'}
        cancelLabel="취소"
        confirmLabel="삭제하기"
        onCancel={editor.handleCancelDelete}
        onConfirm={() => void editor.handleConfirmDelete()}
        isConfirming={editor.isRemoving}
      />
    </>
  );
}
