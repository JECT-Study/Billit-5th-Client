export function redirectNativePath(
  path: string,
  initial: boolean,
  kakaoNativeAppKey: string,
): string | null {
  if (!kakaoNativeAppKey) return path;

  const callbackPrefix = `kakao${kakaoNativeAppKey.toLowerCase()}://oauth`;
  const normalizedPath = path.toLowerCase();
  const nextCharacter = normalizedPath[callbackPrefix.length];
  if (
    normalizedPath.startsWith(callbackPrefix) &&
    (nextCharacter === undefined || '/?#'.includes(nextCharacter))
  ) {
    return initial ? '/' : null;
  }

  return path;
}
