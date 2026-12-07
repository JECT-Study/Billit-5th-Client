import type { InternalAxiosRequestConfig } from 'axios';

import { shouldRetryExpenseQuery } from '@/features/expense/detail/hooks/useExpenseQuery';
import { toApiError, toNetworkError } from '@/mocks/mockHttp';

const config = { headers: {} } as InternalAxiosRequestConfig;

it('403, 404는 다시 시도하지 않고 그 밖의 오류는 세 번까지 다시 시도한다', () => {
  expect(shouldRetryExpenseQuery(0, toApiError(config, 404, 'C', 'm'))).toBe(
    false,
  );
  expect(shouldRetryExpenseQuery(0, toApiError(config, 403, 'C', 'm'))).toBe(
    false,
  );
  expect(shouldRetryExpenseQuery(2, toNetworkError(config))).toBe(true);
  expect(shouldRetryExpenseQuery(3, toNetworkError(config))).toBe(false);
});
