import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';

import {
  makeExpenseCreationRequest,
  type ExpenseCreationInput,
} from '@/features/expense/creation/services/expenseCreationRequest';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';

export function useExpenseReview() {
  const [review, setReview] = useState<{
    request: ExpenseRequest;
    idempotencyKey: string;
  } | null>(null);
  const attempt = useRef<{ body: string; key: string } | null>(null);

  function openReview(input: ExpenseCreationInput) {
    const request = makeExpenseCreationRequest(input);
    const body = JSON.stringify(request);
    if (attempt.current?.body !== body) {
      attempt.current = { body, key: randomUUID() };
    }
    setReview({ request, idempotencyKey: attempt.current.key });
  }

  function handleReviewBack() {
    attempt.current = null;
    setReview(null);
  }

  function closeRejectedReview() {
    setReview(null);
  }

  return { review, openReview, handleReviewBack, closeRejectedReview };
}
