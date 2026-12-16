import { CancelledError } from '@tanstack/react-query';
import { AxiosError, CanceledError, type AxiosResponse } from 'axios';
import { z } from 'zod';

import { RegistrationTokenExpiredError } from '@/features/auth/registrationTokenExpiredError';
import { SocialLoginCancelledError } from '@/features/auth/services/socialSignIn';
import { SessionExpiredError } from '@/features/auth/services/tokenRefresh';
import { createErrorReport } from '@/lib/errorReport';

jest.mock('@react-native-google-signin/google-signin', () => ({}));
jest.mock('@react-native-kakao/core', () => ({}));
jest.mock('@react-native-kakao/user', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));

function httpError(status?: number, url = '/api/v1/trips/9f3c/expenses') {
  return new AxiosError(
    'user@billit.kr',
    status ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_NETWORK,
    {
      url,
      method: 'post',
      params: { code: 'ABC123' },
      data: '{"amount":48000}',
      headers: { Authorization: 'Bearer secret' } as never,
    } as never,
    undefined,
    status
      ? ({ status, data: { message: '단아' }, headers: {} } as AxiosResponse)
      : undefined,
  );
}

function schemaError(schema: z.ZodType, value: unknown) {
  const result = schema.safeParse(value);
  if (result.success) throw new Error('실패해야 하는 값');
  return result.error;
}

describe('전송 제외', () => {
  it.each([
    ['400', httpError(400)],
    ['401', httpError(401)],
    ['404', httpError(404)],
    ['499', httpError(499)],
    ['요청 취소', new CanceledError()],
    ['쿼리 취소', new CancelledError()],
    ['AbortError', Object.assign(new Error(), { name: 'AbortError' })],
    ['소셜 로그인 취소', new SocialLoginCancelledError()],
    ['가입 토큰 만료', new RegistrationTokenExpiredError()],
    ['세션 만료', new SessionExpiredError()],
  ])('%s는 보내지 않는다', (_name, error) => {
    expect(createErrorReport(error)).toBeNull();
  });
});

describe('전송', () => {
  it('5xx는 메서드, 상태, 고정 경로만 담는다', () => {
    expect(createErrorReport(httpError(503))).toEqual({
      tags: {
        http_method: 'POST',
        http_route: '/api/v1/trips/:tripId/expenses',
        http_status: '503',
        error_code: 'ERR_BAD_RESPONSE',
      },
      schemaIssues: [],
    });
  });

  it('네트워크 오류는 상태 없이 오류 코드를 담는다', () => {
    expect(createErrorReport(httpError())?.tags).toEqual({
      http_method: 'POST',
      http_route: '/api/v1/trips/:tripId/expenses',
      error_code: 'ERR_NETWORK',
    });
  });

  it('목록에 없는 경로는 담지 않는다', () => {
    expect(
      createErrorReport(httpError(500, '/secret/9f3c'))?.tags,
    ).not.toHaveProperty('http_route');
  });

  it('스키마 오류는 필드 경로와 오류 코드만 담는다', () => {
    const error = schemaError(
      z.object({
        expenses: z.array(z.object({ amount: z.number() })),
        rates: z.record(z.string(), z.number()),
      }),
      {
        expenses: [{ amount: '48000' }, { amount: '52000' }],
        rates: { 'user@billit.kr': '1' },
      },
    );

    expect(createErrorReport(error)).toEqual({
      tags: {},
      schemaIssues: ['expenses.*.amount:invalid_type', 'rates.*:invalid_type'],
    });
  });

  it.each([new TypeError('user@billit.kr'), '문자열', undefined])(
    '예상하지 못한 값 %p도 내용 없이 보낸다',
    (error) => {
      expect(createErrorReport(error)).toEqual({ tags: {}, schemaIssues: [] });
    },
  );
});
