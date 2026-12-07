import type { InternalAxiosRequestConfig } from 'axios';

import {
  EXPENSE_DELETE_EDIT_LOCKED_MESSAGE,
  EXPENSE_DELETE_SETTLEMENT_LOCKED_MESSAGE,
  getExpenseDeleteOutcome,
} from './expenseDelete';
import { toApiError, toNetworkError } from '@/mocks/mockHttp';

const config = { headers: {} } as InternalAxiosRequestConfig;

it('404는 이미 삭제됐거나 다시 보낸 요청이라 삭제된 것으로 본다', () => {
  expect(
    getExpenseDeleteOutcome(toApiError(config, 404, 'COMMON_NOT_FOUND', 'x')),
  ).toEqual({ isDeleted: true });
});

it('409는 수정 중·정산 중 안내 문구로 바꾼다', () => {
  expect(
    getExpenseDeleteOutcome(
      toApiError(config, 409, 'EXPENSE_EDIT_LOCKED', 'x'),
    ),
  ).toEqual({ isDeleted: false, message: EXPENSE_DELETE_EDIT_LOCKED_MESSAGE });
  expect(
    getExpenseDeleteOutcome(
      toApiError(config, 409, 'EXPENSE_SETTLEMENT_LOCKED', 'x'),
    ),
  ).toEqual({
    isDeleted: false,
    message: EXPENSE_DELETE_SETTLEMENT_LOCKED_MESSAGE,
  });
});

it('그 밖의 오류는 서버 메시지, 없으면 다시 시도 안내를 쓴다', () => {
  expect(
    getExpenseDeleteOutcome(
      toApiError(config, 403, 'COMMON_FORBIDDEN', '권한이 없습니다.'),
    ),
  ).toEqual({ isDeleted: false, message: '권한이 없습니다.' });
  expect(getExpenseDeleteOutcome(toNetworkError(config))).toEqual({
    isDeleted: false,
    message: '지출 내역을 삭제하지 못했어요. 다시 시도해주세요.',
  });
});
