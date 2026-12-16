export function getPrivacyPolicyUrl(): string | null {
  const webUrl = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
  return webUrl ? `${webUrl}/terms/privacy` : null;
}
