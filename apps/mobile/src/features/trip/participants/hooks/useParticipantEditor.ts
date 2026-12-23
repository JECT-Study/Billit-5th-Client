import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import {
  deleteTripGuest,
  saveTripGuest,
} from '@/features/trip/services/tripApi';
import { useDelayedTripTextFieldError } from '@/features/trip/shared/hooks/useDelayedTripTextFieldError';
import { nicknameSchema } from '@/features/trip/shared/tripCreationSchema';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { participantErrorMessage } from '@/features/trip/participants/tripParticipantError';
import { isUnchangedParticipantNickname } from '@/features/trip/participants/participantEditorState';
import { parseApiError } from '@/lib/apiError';

type Props = {
  tripId: string;
  target: Participant | 'new';
  canManage: boolean;
  refresh: () => Promise<void>;
  onFinished: () => void;
};

export function useParticipantEditor({
  tripId,
  target,
  canManage,
  refresh,
  onFinished,
}: Props) {
  const [nickname, setNickname] = useState(
    target === 'new' ? '' : target.tripNickname,
  );
  const [isNicknameDuplicated, setNicknameDuplicated] = useState(false);
  const [isNicknameRequired, setNicknameRequired] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(
    null,
  );
  const [message, setMessage] = useState<string | null>(null);
  const nextToastId = useRef(0);
  const [isDeleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const save = useMutation({
    mutationFn: () =>
      saveTripGuest(
        tripId,
        nickname,
        target !== 'new' ? target.tripMemberId : undefined,
      ),
    retry: false,
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteTripGuest(tripId, id),
    retry: false,
    onSuccess: refresh,
  });
  const isBusy = save.isPending || remove.isPending;
  const nicknameError = useDelayedTripTextFieldError('nickname', nickname);
  const isNicknameUnchanged = isUnchangedParticipantNickname(target, nickname);

  function handleNicknameChange(value: string) {
    nicknameError.clearError();
    setNickname(value);
    setMessage(null);
    setNicknameDuplicated(false);
    setNicknameRequired(false);
    setToast(null);
  }

  function handleNicknameBlur() {
    nicknameError.validateNow();
  }

  async function handleSave() {
    if (!canManage || isBusy || isNicknameUnchanged) return;
    if (nickname.length === 0) {
      setNicknameRequired(true);
      setToast({
        id: ++nextToastId.current,
        message: '필수 입력란을 채워주세요!',
      });
      return;
    }
    if (!nicknameSchema.safeParse(nickname).success) {
      // 입력 직후 바로 누른 경우에도 형식 오류 문구를 보여준다
      nicknameError.validateNow();
      return;
    }
    try {
      await save.mutateAsync();
      Keyboard.dismiss();
      onFinished();
    } catch (error) {
      if (parseApiError(error)?.code === 'TRIP_NICKNAME_DUPLICATED') {
        setNicknameDuplicated(true);
        setToast({ id: ++nextToastId.current, message: '중복된 이름입니다.' });
        setMessage(null);
      } else {
        setMessage(participantErrorMessage(error));
      }
    }
  }

  function handleDelete() {
    if (!canManage || target === 'new' || isBusy) return;
    Keyboard.dismiss();
    setDeleteDialogVisible(true);
  }

  function handleCancelDelete() {
    setDeleteDialogVisible(false);
  }

  async function handleConfirmDelete() {
    if (!canManage || target === 'new' || isBusy) return;
    try {
      await remove.mutateAsync(target.tripMemberId);
      setDeleteDialogVisible(false);
      onFinished();
    } catch (error) {
      setDeleteDialogVisible(false);
      setMessage(participantErrorMessage(error));
    }
  }

  function handleDismissToast() {
    setToast(null);
  }

  return {
    nickname,
    nicknameError: nicknameError.errorMessage,
    isNicknameUnchanged,
    isNicknameDuplicated,
    isNicknameRequired,
    toast,
    message,
    isDeleteDialogVisible,
    isBusy,
    isRemoving: remove.isPending,
    handleNicknameChange,
    handleNicknameBlur,
    handleSave,
    handleDelete,
    handleCancelDelete,
    handleConfirmDelete,
    handleDismissToast,
  };
}
