import { Image, type ImageSource } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, Text as RNText, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import KakaoLogo from '@/assets/images/login/kakao.svg';
import BillitLogo from '@/assets/images/login/logo.svg';
import {
  LOGIN_BUTTON_GAP,
  LOGIN_BUTTON_HEIGHT,
  LOGIN_BUTTONS_BOTTOM_PADDING,
  LOGIN_LOGO_BOTTOM_OFFSET,
  LOGIN_LOGO_CAPTION_GAP,
  LOGIN_LOGO_HEIGHT,
  LOGIN_LOGO_WIDTH,
} from '@/shared/loginLogoLayout';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { Tooltip } from '@/shared/ui/Tooltip';
import { parseApiError } from '@/lib/apiError';
import { COLORS } from '@/theme/theme.generated';

import { loginWithProvider } from '@/features/auth/services/loginWithProvider';
import { getRecentLoginProvider } from '@/features/auth/services/recentLoginStorage';
import { SocialCleanupPendingError } from '@/features/auth/services/socialCleanupGate';
import {
  SocialLoginCancelledError,
  type SocialProvider,
} from '@/features/auth/services/socialSignIn';

const GOOGLE_LOGO = require('@/assets/images/login/google.png') as ImageSource;

const SOCIAL_LOGIN_OPTIONS = [
  {
    id: 'GOOGLE',
    label: '구글로 계속하기',
    logo: (
      <View className="p-2">
        <Image
          source={GOOGLE_LOGO}
          style={{ width: 20, height: 20 }}
          contentFit="contain"
          accessible={false}
        />
      </View>
    ),
    buttonClassName: 'rounded-12 gap-10 p-10 bg-white',
    textClassName: 'text-headline-1 font-semibold text-black',
  },
  {
    id: 'APPLE',
    label: 'Apple로 계속하기',
    // Apple HIG: 로고는 SF Pro의 Apple 글리프(U+F8FF)로 표시
    logo: (
      <RNText
        accessible={false}
        style={{ fontSize: 19, fontWeight: '600', color: COLORS.white }}
      >
        {'\uF8FF'}
      </RNText>
    ),
    buttonClassName: 'rounded-14 gap-[5px] px-[15px] bg-black-100',
    textClassName: 'text-body-1 font-medium text-white',
  },
  {
    id: 'KAKAO',
    label: '카카오 로그인',
    logo: <KakaoLogo width={28} height={28} />,
    buttonClassName: 'rounded-12 gap-0 p-10 bg-social-kakao-background',
    textClassName: 'text-headline-1 font-semibold text-social-kakao-label',
  },
] as const;

// 애플 로그인은 iOS에서만 지원
const VISIBLE_SOCIAL_LOGIN_OPTIONS = SOCIAL_LOGIN_OPTIONS.filter(
  (option) => option.id !== 'APPLE' || Platform.OS === 'ios',
);

export function LoginScreen() {
  const { withdrawal } = useLocalSearchParams<{ withdrawal?: string }>();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [recentProvider, setRecentProvider] = useState<SocialProvider | null>(
    null,
  );

  useEffect(() => {
    getRecentLoginProvider()
      .then(setRecentProvider)
      .catch(() => {});
  }, []);

  async function handlePressSocialLogin(provider: SocialProvider) {
    if (isLoggingIn) {
      return;
    }
    setIsLoggingIn(true);
    try {
      const outcome = await loginWithProvider(provider);
      router.replace(outcome === 'AUTHENTICATED' ? '/trips' : '/signup');
    } catch (error) {
      if (!(error instanceof SocialLoginCancelledError)) {
        Alert.alert(
          '로그인에 실패했어요',
          error instanceof SocialCleanupPendingError
            ? error.message
            : (parseApiError(error)?.message ?? '잠시 후 다시 시도해주세요.'),
        );
      }
    } finally {
      setIsLoggingIn(false);
    }
  }

  return (
    <View className="flex-1">
      <BackgroundGradient />
      <SafeAreaView className="flex-1">
        {/* 로고+문구: 버튼 위 남은 공간의 가운데에서 LOGIN_LOGO_BOTTOM_OFFSET만큼 위로 (Figma 로고 위치와 맞춤) */}
        <View
          className="flex-1 items-center justify-center"
          style={{
            gap: LOGIN_LOGO_CAPTION_GAP,
            paddingBottom: LOGIN_LOGO_BOTTOM_OFFSET,
          }}
        >
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel="Billit"
          >
            <BillitLogo width={LOGIN_LOGO_WIDTH} height={LOGIN_LOGO_HEIGHT} />
          </View>
          <Text className="text-label-1 text-sky-60 font-semibold">
            여행 정산을 쉽고 간편하게
          </Text>
        </View>
        <View
          className="px-16"
          style={{
            gap: LOGIN_BUTTON_GAP,
            paddingBottom: LOGIN_BUTTONS_BOTTOM_PADDING,
          }}
        >
          {VISIBLE_SOCIAL_LOGIN_OPTIONS.map((option) => (
            <SocialLoginButton
              key={option.id}
              label={option.label}
              logo={option.logo}
              buttonClassName={option.buttonClassName}
              textClassName={option.textClassName}
              isRecent={option.id === recentProvider}
              disabled={isLoggingIn}
              onPress={() => handlePressSocialLogin(option.id)}
            />
          ))}
        </View>
      </SafeAreaView>
      {withdrawal === '1' ? (
        <Toast
          message="회원탈퇴가 완료됐어요."
          variant="compact"
          onDismiss={() => router.setParams({ withdrawal: undefined })}
        />
      ) : null}
    </View>
  );
}

// Figma 로컬 페인트 스타일 "bg" (white → sky-gradient-end, 위에서 아래로)
function BackgroundGradient() {
  return (
    <View className="absolute inset-0" pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="loginBackground" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={COLORS.white} />
            <Stop offset="1" stopColor={COLORS['sky-gradient-end']} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#loginBackground)" />
      </Svg>
    </View>
  );
}

type SocialLoginButtonProps = {
  label: string;
  logo: ReactNode;
  buttonClassName: string;
  textClassName: string;
  isRecent: boolean;
  disabled: boolean;
  onPress: () => void;
};

function SocialLoginButton({
  label,
  logo,
  buttonClassName,
  textClassName,
  isRecent,
  disabled,
  onPress,
}: SocialLoginButtonProps) {
  function handlePress() {
    onPress();
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isRecent ? `${label}, 최근 로그인` : label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={handlePress}
        style={{ height: LOGIN_BUTTON_HEIGHT }}
        className={`flex-row items-center justify-center ${buttonClassName} ${disabled ? 'opacity-50' : ''}`}
      >
        {logo}
        <Text className={textClassName}>{label}</Text>
      </Pressable>
      {isRecent && (
        // 버튼 오른쪽 위에 걸쳐 표시. 꼬리 끝이 버튼 위쪽 모서리에 닿는다
        <View className="absolute -top-28 right-16">
          <Tooltip label="최근 로그인" />
        </View>
      )}
    </View>
  );
}
