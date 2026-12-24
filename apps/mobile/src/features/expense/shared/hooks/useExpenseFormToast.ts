import { useCallback, useState } from 'react';

export type ExpenseFormToastVariant = 'standard' | 'compact';

export function useExpenseFormToast() {
  // 같은 문구를 다시 띄워도 새로 보이도록 순번을 key로 쓴다. 0이면 숨긴다.
  const [sequence, setSequence] = useState(0);
  const [message, setMessage] = useState('');
  const [variant, setVariant] = useState<ExpenseFormToastVariant>('standard');

  const show = useCallback(
    (
      nextMessage: string,
      nextVariant: ExpenseFormToastVariant = 'standard',
    ) => {
      setMessage(nextMessage);
      setVariant(nextVariant);
      setSequence((current) => current + 1);
    },
    [],
  );
  const dismiss = useCallback(() => setSequence(0), []);

  return { sequence, message, variant, show, dismiss };
}

export type ExpenseFormToast = ReturnType<typeof useExpenseFormToast>;
