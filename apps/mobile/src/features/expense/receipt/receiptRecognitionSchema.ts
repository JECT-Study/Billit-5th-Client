import { z } from 'zod';

// 서버는 읽지 못한 값을 null로 준다. 금액은 소수점 이하 2자리 문자열이다.
const nullableTextSchema = z.string().nullable();

export const receiptItemSchema = z.object({
  name: nullableTextSchema,
  amount: nullableTextSchema,
  discountAmount: nullableTextSchema,
});

// amount는 상품 할인과 전체 할인을 모두 적용한 실제 결제 금액이다.
export const receiptRecognitionSchema = z.object({
  name: nullableTextSchema,
  paidDate: nullableTextSchema,
  currency: nullableTextSchema,
  amount: nullableTextSchema,
  discountAmount: nullableTextSchema,
  items: z
    .array(receiptItemSchema)
    .transform((items) =>
      items.filter(
        (item) =>
          item.name?.trim() ||
          item.amount?.trim() ||
          item.discountAmount?.trim(),
      ),
    ),
});

export type ReceiptRecognition = z.infer<typeof receiptRecognitionSchema>;
