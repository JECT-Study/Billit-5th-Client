import { PAYMENT_METHOD_LABELS, PAYMENT_METHOD_OPTIONS } from './paymentMethod';

it('결제 수단 버튼은 현금, 카드, 트래블카드 순서다', () => {
  expect(PAYMENT_METHOD_OPTIONS).toEqual(['현금', '카드', '트래블카드']);
  expect(PAYMENT_METHOD_LABELS.TRAVEL_CARD).toBe('트래블카드');
});
