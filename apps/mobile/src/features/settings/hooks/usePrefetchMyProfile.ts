import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { meKeys } from '@/features/settings/meKeys';
import { getMe } from '@/features/settings/services/meApi';

function ignore() {
  // 에러를 일부러 무시한다. 마이 화면이 다시 요청한다.
}

/**
 * 탭 화면이 열리면 내 프로필을 미리 받아, 마이 탭을 열 때 닉네임이 늦게 채워지지 않게 한다.
 * 같은 쿼리 키라서 마이 화면은 받아 둔 값을 바로 보여주고 뒤에서 새로 받는다.
 */
export function usePrefetchMyProfile() {
  const queryClient = useQueryClient();

  useEffect(() => {
    queryClient
      .prefetchQuery({ queryKey: meKeys.profile(), queryFn: getMe })
      .catch(ignore);
  }, [queryClient]);
}
