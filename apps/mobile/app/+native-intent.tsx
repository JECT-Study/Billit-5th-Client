import { redirectNativePath } from '@/features/auth/services/redirectNativePath';
import { socialConfig } from '@/features/auth/services/socialConfig';

export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}) {
  return redirectNativePath(path, initial, socialConfig.kakaoNativeAppKey);
}
