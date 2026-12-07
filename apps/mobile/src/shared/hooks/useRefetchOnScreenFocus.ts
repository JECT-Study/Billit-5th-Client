import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

/**
 * 다른 화면에 갔다가 이 화면으로 돌아오면 다시 받는다.
 * 스택에 남아 있던 화면은 새로 그려지지 않아 쿼리가 다시 실행되지 않기 때문이다.
 * 처음 화면이 열릴 때는 쿼리가 이미 받으므로 건너뛴다.
 */
export function useRefetchOnScreenFocus(
  refetch: () => unknown,
  isEnabled = true,
) {
  const isFirstFocusRef = useRef(true);
  const refetchRef = useRef(refetch);
  const isEnabledRef = useRef(isEnabled);

  useEffect(() => {
    refetchRef.current = refetch;
    isEnabledRef.current = isEnabled;
  });

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocusRef.current) {
        isFirstFocusRef.current = false;
        return;
      }
      if (isEnabledRef.current) void refetchRef.current();
    }, []),
  );
}
