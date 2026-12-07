import { apiClient } from '@/lib/api';
import {
  makeReceiptRecognitionParts,
  recognizeReceipt,
} from '@/features/expense/receipt/services/receiptRecognitionApi';

jest.mock('@/lib/tokenStorage', () => ({
  mobileTokenStorage: { getToken: jest.fn(), setToken: jest.fn() },
}));

const image = {
  uri: 'file:///receipt.jpg',
  mimeType: 'image/jpeg',
  fileName: 'receipt.jpg',
};

it('이미지 파트와 JSON request 파트를 만든다', () => {
  expect(makeReceiptRecognitionParts(image, 'EQUAL')).toEqual([
    [
      'image',
      { uri: 'file:///receipt.jpg', type: 'image/jpeg', name: 'receipt.jpg' },
    ],
    ['request', { string: '{"splitType":"EQUAL"}', type: 'application/json' }],
  ]);
});

it('여행의 영수증 인식 경로로 multipart 요청을 보내고 응답을 검증한다', async () => {
  const data = {
    name: 'Sushi Bar',
    paidDate: '2026-11-05',
    currency: 'JPY',
    amount: '1100.00',
    discountAmount: null,
    items: [],
  };
  const post = jest
    .spyOn(apiClient, 'post')
    .mockResolvedValue({ data: { data } });
  await expect(recognizeReceipt('123', image, 'EQUAL')).resolves.toEqual(data);
  expect(post).toHaveBeenCalledWith(
    '/api/v1/trips/123/receipt-recognitions',
    expect.any(FormData),
    expect.objectContaining({
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  );
});

it('응답 형식이 다르면 실패한다', async () => {
  jest
    .spyOn(apiClient, 'post')
    .mockResolvedValue({ data: { data: { originalAmount: '1200.00' } } });
  await expect(recognizeReceipt('123', image, 'EQUAL')).rejects.toThrow();
});
