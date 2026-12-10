import { useMutation } from '@tanstack/react-query';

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
  useReceiptRecognition('42', undefined, onRecognized, onError);
  const options = jest.mocked(useMutation).mock.calls[0]?.[0];
  if (!options) throw new Error('mutation options missing');
  return { options, onRecognized, onError };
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
