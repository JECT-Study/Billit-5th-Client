export type TermsPath =
  'privacy' | 'ocr' | 'usage_analytics' | 'error_analytics';

export function getTermsUrl(path: TermsPath): string | null {
  const webUrl = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
  return webUrl ? `${webUrl}/terms/${path}` : null;
}

export function getPrivacyPolicyUrl(): string | null {
  return getTermsUrl('privacy');
}
