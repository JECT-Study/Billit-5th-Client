import '@/global.css';
import '@/shared/ui/cssInterop';

import * as Sentry from '@sentry/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { router, Stack, usePathname, useSegments } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { SplashOverlay } from '@/shared/ui/SplashOverlay';
import { initAnalytics, useScreenTracking } from '@/lib/analytics';
import { apiClient } from '@/lib/api';
import { usePreviewUpdate } from '@/lib/previewUpdate';
import { setUpPushNotifications } from '@/lib/pushNotifications';
import { connectQueryFocusToAppState, queryClient } from '@/lib/queryClient';
import { initSentry } from '@/lib/sentry';

import { onSessionExpired } from '@/features/auth/services/sessionEvents';
import { attachTokenRefresh } from '@/features/auth/services/tokenRefresh';
import { PushNotificationHandler } from '@/features/notification/components/PushNotificationHandler';
import { useNotificationPermissionRequest } from '@/features/notification/hooks/useNotificationPermissionRequest';
import { usePushTokenRegistration } from '@/features/notification/hooks/usePushTokenRegistration';

initSentry();
initAnalytics();
setUpPushNotifications();

// 회원 API가 401이면 토큰을 갱신하고 다시 보낸다
attachTokenRefresh(apiClient);
connectQueryFocusToAppState();

const isMockApiEnabled =
  __DEV__ && process.env.EXPO_PUBLIC_USE_MOCK_API === 'true';

function RootLayout() {
  const [isFontsLoaded, fontLoadError] = useFonts({
    'BillitSans-Regular': require('../../../packages/fonts/BillitSans-Regular.ttf'),
    'BillitSans-Medium': require('../../../packages/fonts/BillitSans-Medium.ttf'),
    'BillitSans-SemiBold': require('../../../packages/fonts/BillitSans-SemiBold.ttf'),
    'BillitSans-Bold': require('../../../packages/fonts/BillitSans-Bold.ttf'),
  });

  usePreviewUpdate();
  useScreenTracking();
  usePushTokenRegistration();

  const pathname = usePathname();
  const segments = useSegments();
  const hasEnteredTabs = useRef(false);
  const [isMockingReady, setMockingReady] = useState(!isMockApiEnabled);
  const [isFirstScreenShown, setFirstScreenShown] = useState(false);
  const [isSplashFinished, setSplashFinished] = useState(false);
  const isAppLoaded =
    (isFontsLoaded || fontLoadError !== null) && isMockingReady;
  // 권한 창이 스플래시를 가리지 않게 한다.
  useNotificationPermissionRequest(isSplashFinished);
  const isInTabs = segments[0] === '(tabs)';
  // 정산 단계의 안쪽 스택이 스와이프를 처리한다.
  const isSettlementCreation = /^\/trips\/[^/]+\/settlements\/new(?:\/|$)/.test(
    pathname,
  );
  const isAuthPath =
    pathname === '/' ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/onboarding';

  useEffect(
    () =>
      onSessionExpired((reason) => {
        hasEnteredTabs.current = false;
        router.replace(
          reason === 'withdrawal'
            ? { pathname: '/login', params: { withdrawal: '1' } }
            : '/login',
        );
      }),
    [],
  );

  useEffect(() => {
    if (isInTabs) {
      hasEnteredTabs.current = true;
      return;
    }

    if (hasEnteredTabs.current && isAuthPath) {
      router.replace('/trips');
    }
  }, [isAuthPath, isInTabs]);

  useEffect(() => {
    if (!isMockApiEnabled) return;

    void import('@/mocks')
      .then(({ enableMocking }) => enableMocking())
      .catch((error: unknown) => {
        console.warn('개발용 API 목을 시작하지 못했습니다.', error);
      })
      .finally(() => setMockingReady(true));
  }, []);

  // '/'는 세션을 확인하고 첫 화면으로 보내는 빈 화면이다.
  const isAppReady = isAppLoaded && pathname !== '/';

  return (
    <>
      {isAppLoaded && (
        <QueryClientProvider client={queryClient}>
          <PushNotificationHandler isInTabs={isInTabs} />
          <Stack
            screenOptions={{
              headerShown: false,
              // 첫 화면이 밀려 들어오는 중에 스플래시가 걷히지 않게 한다.
              animation: isFirstScreenShown ? 'default' : 'none',
            }}
            screenListeners={({ route }) => ({
              transitionEnd: () => {
                if (route.name !== 'index') setFirstScreenShown(true);
              },
            })}
          >
            <Stack.Screen name="(auth)" options={{ gestureEnabled: false }} />
            <Stack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
            <Stack.Screen
              name="(flows)"
              options={{ gestureEnabled: !isSettlementCreation }}
            />
            <Stack.Screen name="(modals)" options={{ presentation: 'modal' }} />
            <Stack.Screen
              name="(overlays)"
              options={{
                presentation: 'transparentModal',
                // 딤과 시트는 화면 안에서 직접 애니메이션한다.
                animation: 'none',
                gestureEnabled: false,
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
          </Stack>
        </QueryClientProvider>
      )}
      <SplashOverlay
        isAppReady={isAppReady}
        onFinish={() => setSplashFinished(true)}
      />
    </>
  );
}

export default Sentry.wrap(RootLayout);
