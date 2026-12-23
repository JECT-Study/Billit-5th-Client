import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { useParticipantEditor } from './useParticipantEditor';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: jest.fn(),
  useRef: jest.fn((value) => ({ current: value })),
}));
jest.mock('@tanstack/react-query', () => ({ useMutation: jest.fn() }));
jest.mock('@/features/trip/shared/hooks/useDelayedTripTextFieldError', () => ({
  useDelayedTripTextFieldError: () => ({
    errorMessage: undefined,
    clearError: jest.fn(),
    validateNow: jest.fn(),
  }),
}));
jest.mock('@/features/trip/services/tripApi', () => ({
  deleteTripGuest: jest.fn(),
  saveTripGuest: jest.fn(),
}));

const onFinished = jest.fn();
const save = jest.fn();
const remove = jest.fn();
const setState = jest.fn();
const participant = { tripMemberId: '1', tripNickname: '민지' };

function useTestEditor(nickname: string, isPending = false) {
  jest
    .mocked(useState)
    .mockReturnValueOnce([nickname, setState])
    .mockReturnValueOnce([false, setState])
    .mockReturnValueOnce([false, setState])
    .mockReturnValueOnce([null, setState])
    .mockReturnValueOnce([null, setState])
    .mockReturnValueOnce([false, setState]);
  jest
    .mocked(useMutation)
    .mockReturnValueOnce({ mutateAsync: save, isPending } as never)
    .mockReturnValueOnce({ mutateAsync: remove, isPending: false } as never);
  return useParticipantEditor({
    tripId: 'trip-1',
    target: participant as never,
    canManage: true,
    refresh: jest.fn(),
    onFinished,
  });
}

describe('참여자 편집 완료', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    save.mockResolvedValue(undefined);
    remove.mockResolvedValue(undefined);
  });

  it('변경하지 않은 닉네임은 저장하거나 화면을 닫지 않는다', async () => {
    const result = useTestEditor('민지');
    await result.handleSave();
    expect(result.isNicknameUnchanged).toBe(true);
    expect(save).not.toHaveBeenCalled();
    expect(onFinished).not.toHaveBeenCalled();
  });

  it('저장이 성공하면 스택에서 편집 화면을 닫는다', async () => {
    const result = useTestEditor('민서');
    await result.handleSave();
    expect(save).toHaveBeenCalledTimes(1);
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('저장 실패나 저장 중에는 편집 화면을 닫지 않는다', async () => {
    save.mockRejectedValueOnce(new Error('network'));
    await useTestEditor('민서').handleSave();
    expect(onFinished).not.toHaveBeenCalled();
    save.mockClear();
    await useTestEditor('민서', true).handleSave();
    expect(save).not.toHaveBeenCalled();
    expect(onFinished).not.toHaveBeenCalled();
  });

  it('참여자 삭제가 성공하면 스택에서 편집 화면을 닫는다', async () => {
    await useTestEditor('민지').handleConfirmDelete();
    expect(remove).toHaveBeenCalledWith('1');
    expect(onFinished).toHaveBeenCalledTimes(1);
  });
});
