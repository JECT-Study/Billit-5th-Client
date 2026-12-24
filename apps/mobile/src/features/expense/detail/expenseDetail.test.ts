import type { InternalAxiosRequestConfig } from 'axios';

import {
  DELETED_EXPENSE_NOTICE,
  getExpenseDetailNotice,
  getExpenseLoadErrorNotice,
} from './expenseDetail';
import { DELETED_TRIP_NOTICE } from '@/features/trip/settings/tripSettings';
import { toApiError, toNetworkError } from '@/mocks/mockHttp';

const config = { headers: {} } as InternalAxiosRequestConfig;
const apiError = (status: number, message = '서버 메시지') =>
  toApiError(config, status, 'CODE', message);

describe('getExpenseLoadErrorNotice', () => {
  it('404는 삭제된 지출로 안내하고 이전 화면으로 돌아간다', () => {
    expect(getExpenseLoadErrorNotice(apiError(404))).toEqual(
      DELETED_EXPENSE_NOTICE,
    );
  });

  it('403은 여행 목록으로 보낸다', () => {
    expect(getExpenseLoadErrorNotice(apiError(403))).toEqual({
      message: '이 여행방에 접근할 수 없어요.',
      exitTo: 'trips',
    });
  });

  it('그 밖의 오류는 서버 메시지나 기본 문구로 이전 화면으로 돌아간다', () => {
    expect(getExpenseLoadErrorNotice(apiError(500))).toEqual({
      message: '서버 메시지',
      exitTo: 'back',
    });
    expect(getExpenseLoadErrorNotice(toNetworkError(config))).toEqual({
      message: '지출 내역을 불러오지 못했어요. 다시 시도해주세요.',
      exitTo: 'back',
    });
  });
});

describe('getExpenseDetailNotice', () => {
  const base = {
    tripId: '1',
    expenseId: '501',
    expenseError: null,
    tripError: null,
  };

  it('오류가 없으면 안내하지 않는다', () => {
    expect(getExpenseDetailNotice(base)).toBeNull();
  });

  it('라우트 파라미터가 없으면 삭제된 지출로 안내한다', () => {
    expect(getExpenseDetailNotice({ ...base, expenseId: undefined })).toEqual(
      DELETED_EXPENSE_NOTICE,
    );
  });

  it('지출 조회 오류를 여행 조회 오류보다 먼저 안내한다', () => {
    expect(
      getExpenseDetailNotice({
        ...base,
        expenseError: apiError(404),
        tripError: apiError(404),
      }),
    ).toEqual(DELETED_EXPENSE_NOTICE);
  });

  it('여행 조회 오류는 여행 상세의 안내를 따른다', () => {
    expect(
      getExpenseDetailNotice({ ...base, tripError: apiError(404) }),
    ).toEqual(DELETED_TRIP_NOTICE);
  });
});
