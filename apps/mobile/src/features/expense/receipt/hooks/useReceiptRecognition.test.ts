import { useMutation } from '@tanstack/react-query';
import { AxiosError } from 'axios';

import { useReceiptRecognition } from '@/features/expense/receipt/hooks/useReceiptRecognition';
import { recognizeReceipt } from '@/features/expense/receipt/services/receiptRecognitionApi';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: jest.fn(),
  useRef: jest.fn(() => ({ current: false })),
}));
jest.mock('@tanstack/react-query', () => ({ useMutation: jest.fn() }));
jest.mock('@/features/expense/receipt/services/receiptRecognitionApi', () => ({
  recognizeReceipt: jest.fn(),
}));

const image = {
  uri: 'file:///receipt.jpg',
  mimeType: 'image/jpeg',
  fileName: 'receipt.jpg',
};
const emptyReceipt = {
  name: null,
  paidDate: null,
  currency: null,
  amount: null,
  discountAmount: null,
  items: [],
};

function useTestSetup() {
  jest
    .mocked(useMutation)
    .mockReturnValue({ mutate: jest.fn(), isPending: false } as never);
  const onRecognized = jest.fn();
  const onError = jest.fn();
  const onConsentRequired = jest.fn();
  useReceiptRecognition(
    '42',
    undefined,
    onRecognized,
    onError,
    onConsentRequired,
  );
  const options = jest.mocked(useMutation).mock.calls[0]?.[0];
  if (!options) throw new Error('mutation options missing');
  return { options, onRecognized, onError, onConsentRequired };
}

beforeEach(() => jest.clearAllMocks());

it('빠른 입력은 선택한 여행방으로 품목별 영수증 인식을 요청한다', () => {
  const { options } = useTestSetup();
  (options.mutationFn as (input: unknown) => unknown)({ image, mode: 'auto' });
  expect(recognizeReceipt).toHaveBeenCalledWith('42', image, 'BY_ITEM');
});

it('비어 있는 인식 결과는 실패로 안내한다', () => {
  const { options, onRecognized, onError } = useTestSetup();
  (
    options.onSuccess as (
      data: unknown,
      variables: unknown,
      context: unknown,
    ) => void
  )(emptyReceipt, { image, mode: 'auto' }, { startedAt: Date.now() });
  expect(onError).toHaveBeenCalledWith('영수증 인식에 실패했어요');
  expect(onRecognized).not.toHaveBeenCalled();
});

it('유효한 품목이 여러 개면 품목별 결과를 전달한다', () => {
  const { options, onRecognized } = useTestSetup();
  const item = { name: '음료', amount: '10.00', discountAmount: null };
  (
    options.onSuccess as (
      data: unknown,
      variables: unknown,
      context: unknown,
    ) => void
  )(
    { ...emptyReceipt, amount: '20.00', items: [item, item] },
    { image, mode: 'auto' },
    { startedAt: Date.now() },
  );
  expect(onRecognized).toHaveBeenCalledWith(
    expect.objectContaining({ splitType: 'BY_ITEM', items: [item, item] }),
  );
});

function toApiError(status: number, code: string) {
  return new AxiosError('error', undefined, undefined, undefined, {
    status,
    data: { code, message: '서버 메시지' },
  } as never);
}

type OnError = (error: unknown, variables: unknown) => void;

it('국외 이전 동의가 없어 거절되면 실패 안내 대신 요청을 넘겨 동의를 받게 한다', () => {
  const { options, onError, onConsentRequired } = useTestSetup();
  const request = { image, mode: 'auto' };
  (options.onError as OnError)(
    toApiError(403, 'EXPENSE_RECEIPT_CONSENT_REQUIRED'),
    request,
  );
  expect(onConsentRequired).toHaveBeenCalledWith(request);
  expect(onError).not.toHaveBeenCalled();
});

it('여행 참여 권한이 없는 403은 서버 안내를 보여 준다', () => {
  const { options, onError, onConsentRequired } = useTestSetup();
  (options.onError as OnError)(toApiError(403, 'COMMON_FORBIDDEN'), {
    image,
    mode: 'auto',
  });
  expect(onError).toHaveBeenCalledWith('서버 메시지');
  expect(onConsentRequired).not.toHaveBeenCalled();
});
