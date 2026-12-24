import { CancelledError } from '@tanstack/react-query';
import { isAxiosError, isCancel } from 'axios';
import { z } from 'zod';

import { getApiRouteTemplate } from '@/lib/apiRouteTemplate';
import { ExpectedError } from '@/lib/expectedError';

export type ErrorReport = {
  tags: Record<string, string>;
  schemaIssues: string[];
};

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const NETWORK_ERROR_CODES = [
  'ERR_NETWORK',
  'ERR_BAD_RESPONSE',
  'ERR_BAD_OPTION',
  'ERR_INVALID_URL',
  'ECONNABORTED',
  'ETIMEDOUT',
];
const FIELD_NAME_PATTERN = /^[A-Za-z]{1,40}$/;
const MAX_SCHEMA_ISSUES = 10;

function isExcluded(error: unknown) {
  if (
    error instanceof ExpectedError ||
    error instanceof CancelledError ||
    isCancel(error) ||
    (error instanceof Error && error.name === 'AbortError')
  ) {
    return true;
  }
  const status = isAxiosError(error) ? error.response?.status : undefined;
  return status !== undefined && status >= 400 && status < 500;
}

function getHttpTags(error: unknown) {
  if (!isAxiosError(error)) return {};
  const method = error.config?.method?.toUpperCase();
  const route = getApiRouteTemplate(error.config?.url);
  const status = error.response?.status;
  return {
    ...(method && HTTP_METHODS.includes(method) ? { http_method: method } : {}),
    ...(route ? { http_route: route } : {}),
    ...(status ? { http_status: String(status) } : {}),
    ...(error.code && NETWORK_ERROR_CODES.includes(error.code)
      ? { error_code: error.code }
      : {}),
  };
}

// 배열 순서나 동적 키에는 응답 값이 드러날 수 있어 필드 이름만 남긴다.
function toFieldPath(path: readonly PropertyKey[]) {
  return path
    .map((key) =>
      typeof key === 'string' && FIELD_NAME_PATTERN.test(key) ? key : '*',
    )
    .join('.');
}

function getSchemaIssues(error: unknown) {
  if (!(error instanceof z.ZodError)) return [];
  const issues = error.issues.map(
    ({ path, code }) => `${toFieldPath(path)}:${code}`,
  );
  return [...new Set(issues)].slice(0, MAX_SCHEMA_ISSUES);
}

// 보내지 않을 오류면 null을 돌려준다.
export function createErrorReport(error: unknown): ErrorReport | null {
  if (isExcluded(error)) return null;
  return { tags: getHttpTags(error), schemaIssues: getSchemaIssues(error) };
}
