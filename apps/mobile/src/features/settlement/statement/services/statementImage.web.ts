import type { StatementImageResult } from '@/features/settlement/statement/services/statementImage';

// expo-media-library는 웹 구현이 없는 네이티브 모듈을 불러오는 즉시 상속해서, 웹 정적 렌더링(eas update)이 깨진다.
export function saveStatementImage(): Promise<StatementImageResult> {
  return Promise.resolve('failed');
}

export function shareStatementImage(): Promise<StatementImageResult> {
  return Promise.resolve('shareUnavailable');
}
