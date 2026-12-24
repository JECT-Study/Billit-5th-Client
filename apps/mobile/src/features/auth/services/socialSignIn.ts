import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { initializeKakaoSDK } from '@react-native-kakao/core';
import {
  login as loginWithKakaoSdk,
  logout as logoutKakao,
} from '@react-native-kakao/user';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform } from 'react-native';

import { resolveAppleFullName } from '@/features/auth/services/appleFullNameCache';
import { socialConfig } from '@/features/auth/services/socialConfig';
import { waitForSocialCleanup } from '@/features/auth/services/socialCleanupGate';
import { ExpectedError } from '@/lib/expectedError';

export type SocialProvider = 'GOOGLE' | 'KAKAO' | 'APPLE';

export type SocialCredential =
  | { provider: 'GOOGLE' | 'KAKAO'; idToken: string }
  | {
      provider: 'APPLE';
      idToken: string;
      authorizationCode: string;
      fullName?: string;
    };

export class SocialLoginCancelledError extends ExpectedError {
  constructor() {
    super('소셜 로그인이 취소되었습니다.');
  }
}

// SDK가 취소를 에러 code로 알려주면 취소 에러로 바꾸고, 아니면 그대로 던진다
function throwCancelledOrRethrow(error: unknown, cancelCode: string): never {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === cancelCode
  ) {
    throw new SocialLoginCancelledError();
  }
  throw error;
}

let isGoogleConfigured = false;

function configureGoogle() {
  if (isGoogleConfigured) {
    return;
  }
  GoogleSignin.configure({
    webClientId: socialConfig.googleWebClientId,
    iosClientId: socialConfig.googleIosClientId,
  });
  isGoogleConfigured = true;
}

let kakaoInitPromise: Promise<void> | null = null;

function initializeKakao() {
  // 실패하면 비워서 다음 시도에서 다시 초기화한다
  kakaoInitPromise ??= initializeKakaoSDK(socialConfig.kakaoNativeAppKey).catch(
    (error: unknown) => {
      kakaoInitPromise = null;
      throw error;
    },
  );
  return kakaoInitPromise;
}

async function requestGoogleCredential(): Promise<SocialCredential> {
  configureGoogle();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();

  if (response.type === 'cancelled') {
    throw new SocialLoginCancelledError();
  }
  if (!response.data.idToken) {
    throw new Error('구글 idToken이 없습니다. webClientId 설정을 확인하세요.');
  }

  return { provider: 'GOOGLE', idToken: response.data.idToken };
}

async function requestKakaoCredential(): Promise<SocialCredential> {
  await initializeKakao();
  const token = await loginWithKakaoSdk().catch((error: unknown) =>
    throwCancelledOrRethrow(error, 'Cancelled'),
  );

  if (!token.idToken) {
    throw new Error(
      '카카오 idToken이 없습니다. 카카오 콘솔의 OpenID Connect 활성화를 확인하세요.',
    );
  }

  return { provider: 'KAKAO', idToken: token.idToken };
}

async function requestAppleCredential(): Promise<SocialCredential> {
  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME],
  }).catch((error: unknown) =>
    throwCancelledOrRethrow(error, 'ERR_REQUEST_CANCELED'),
  );

  if (!credential.identityToken || !credential.authorizationCode) {
    throw new Error('애플 identityToken 또는 authorizationCode가 없습니다.');
  }

  // 이름은 첫 로그인 때만 내려옴. BE 로그인 실패 후 재시도면 기억해 둔 이름을 쓴다
  const fullName = resolveAppleFullName(
    credential.user,
    [credential.fullName?.familyName, credential.fullName?.givenName]
      .filter(Boolean)
      .join('') || null,
  );

  return {
    provider: 'APPLE',
    idToken: credential.identityToken,
    authorizationCode: credential.authorizationCode,
    ...(fullName ? { fullName } : {}),
  };
}

export async function requestSocialCredential(
  provider: SocialProvider,
): Promise<SocialCredential> {
  await waitForSocialCleanup();
  switch (provider) {
    case 'GOOGLE':
      return requestGoogleCredential();
    case 'KAKAO':
      return requestKakaoCredential();
    case 'APPLE':
      return requestAppleCredential();
  }
}

// Apple 인증은 기기에 별도 SDK 로그아웃 API가 없고 서버가 연결 해제를 요청한다.
export async function clearSocialSession(provider: SocialProvider) {
  if (Platform.OS === 'web' || provider === 'APPLE') return;
  if (provider === 'GOOGLE') {
    configureGoogle();
    await GoogleSignin.signOut();
  } else {
    await initializeKakao();
    await logoutKakao();
  }
}
