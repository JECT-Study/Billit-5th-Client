import { apiClient } from '@/lib/api';
import {
  receiptRecognitionSchema,
  type ReceiptRecognition,
} from '@/features/expense/receipt/receiptRecognitionSchema';

export type ReceiptSplitType = 'EQUAL' | 'BY_ITEM';

export type ReceiptImage = {
  uri: string;
  mimeType: string;
  fileName: string;
};

const RECOGNITION_TIMEOUT_MS = 60_000;

// React Native FormData는 uri가 있는 값을 파일 파트로, string이 있는 값을 type을 Content-Type으로 둔 문자열 파트로 보낸다
export function makeReceiptRecognitionParts(
  image: ReceiptImage,
  splitType: ReceiptSplitType,
) {
  return [
    ['image', { uri: image.uri, type: image.mimeType, name: image.fileName }],
    [
      'request',
      { string: JSON.stringify({ splitType }), type: 'application/json' },
    ],
  ] as const;
}

export async function recognizeReceipt(
  tripId: string,
  image: ReceiptImage,
  splitType: ReceiptSplitType,
): Promise<ReceiptRecognition> {
  const form = new FormData();
  for (const [name, value] of makeReceiptRecognitionParts(image, splitType)) {
    form.append(name, value as unknown as Blob);
  }
  const response = await apiClient.post<{ data: unknown }>(
    `/api/v1/trips/${encodeURIComponent(tripId)}/receipt-recognitions`,
    form,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: RECOGNITION_TIMEOUT_MS,
    },
  );
  return receiptRecognitionSchema.parse(response.data.data);
}
