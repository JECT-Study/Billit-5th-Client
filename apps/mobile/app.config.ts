import type { ExpoConfig } from 'expo/config';

type AppEnv = 'development' | 'production';

const appEnv: AppEnv =
  process.env.APP_ENV === 'production' ? 'production' : 'development';

const easProjectId =
  process.env.EAS_PROJECT_ID ?? 'a8b2d0e5-bb17-43d9-b41e-d2fab0ef17b8';

// 소셜 로그인 공개 식별자
const googleClientIds: Record<
  AppEnv,
  { webClientId: string; iosClientId: string }
> = {
  development: {
    webClientId:
      '340075255253-4krej20mcmgkfqubc1urgeiavbnidchd.apps.googleusercontent.com',
    iosClientId:
      '340075255253-1pl65qu5brsind4l55r6fq21ol465aso.apps.googleusercontent.com',
  },
  production: {
    webClientId:
      '57223671245-pbjmh9rbfgft56fat2e9e9c2joqaeoum.apps.googleusercontent.com',
    iosClientId:
      '57223671245-5dsesnakhjhm2qcfl9d7f184odtod4m8.apps.googleusercontent.com',
  },
};
const kakaoNativeAppKey = 'd0e43e75e5cbbc817e4603bcdb10d7a5';

const { webClientId: googleWebClientId, iosClientId: googleIosClientId } =
  googleClientIds[appEnv];

// iOS client ID를 뒤집은 값이 Google Sign-In URL scheme
const googleIosUrlScheme = `com.googleusercontent.apps.${googleIosClientId.replace(
  '.apps.googleusercontent.com',
  '',
)}`;

// iOS 권한 요청 팝업 문구
const cameraPermission =
  '영수증을 촬영해 지출 정보를 자동으로 입력하기 위해 카메라에 접근합니다.';
const photosPermission =
  '선택한 영수증 사진으로 지출 정보를 자동으로 입력하기 위해 사진에 접근합니다.';
const savePhotosPermission =
  '정산서 이미지를 앨범에 저장하기 위해 사진에 접근합니다.';

const APP_FUNCTIONALITY = 'NSPrivacyCollectedDataTypePurposeAppFunctionality';
const ANALYTICS = 'NSPrivacyCollectedDataTypePurposeAnalytics';

function collectedData(type: string, linked: boolean, purposes: string[]) {
  return {
    NSPrivacyCollectedDataType: type,
    NSPrivacyCollectedDataTypeLinked: linked,
    NSPrivacyCollectedDataTypeTracking: false,
    NSPrivacyCollectedDataTypePurposes: purposes,
  };
}

const config: ExpoConfig = {
  name: 'Billit',
  slug: 'billit',
  owner: 'jectbillit',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'billit',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: 'app.billit.mobile',
    config: {
      usesNonExemptEncryption: false,
    },
    appleTeamId: '47PCQDM827',
    usesAppleSignIn: true,
    googleServicesFile: `./firebase/${appEnv}/GoogleService-Info.plist`,
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
          NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
        },
        {
          NSPrivacyAccessedAPIType:
            'NSPrivacyAccessedAPICategorySystemBootTime',
          NSPrivacyAccessedAPITypeReasons: ['35F9.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
          NSPrivacyAccessedAPITypeReasons: ['C617.1'],
        },
      ],
      NSPrivacyCollectedDataTypes: [
        collectedData('NSPrivacyCollectedDataTypeUserID', true, [
          APP_FUNCTIONALITY,
        ]),
        collectedData('NSPrivacyCollectedDataTypeDeviceID', true, [
          APP_FUNCTIONALITY,
          ANALYTICS,
        ]),
        collectedData('NSPrivacyCollectedDataTypePhotosorVideos', true, [
          APP_FUNCTIONALITY,
        ]),
        collectedData('NSPrivacyCollectedDataTypeOtherUserContent', true, [
          APP_FUNCTIONALITY,
        ]),
        collectedData('NSPrivacyCollectedDataTypePurchaseHistory', true, [
          APP_FUNCTIONALITY,
        ]),
        collectedData('NSPrivacyCollectedDataTypePaymentInfo', true, [
          APP_FUNCTIONALITY,
        ]),
        collectedData('NSPrivacyCollectedDataTypeOtherFinancialInfo', true, [
          APP_FUNCTIONALITY,
        ]),
        collectedData('NSPrivacyCollectedDataTypeCoarseLocation', false, [
          ANALYTICS,
        ]),
        collectedData('NSPrivacyCollectedDataTypeProductInteraction', true, [
          APP_FUNCTIONALITY,
          ANALYTICS,
        ]),
        collectedData('NSPrivacyCollectedDataTypeCrashData', false, [
          APP_FUNCTIONALITY,
        ]),
        collectedData('NSPrivacyCollectedDataTypeOtherDiagnosticData', true, [
          APP_FUNCTIONALITY,
          ANALYTICS,
        ]),
        collectedData('NSPrivacyCollectedDataTypeOtherDataTypes', true, [
          APP_FUNCTIONALITY,
        ]),
      ],
    },
  },
  android: {
    package: 'app.billit.mobile',
    adaptiveIcon: {
      backgroundColor: '#73CEFF',
      foregroundImage: './assets/images/android-icon-foreground.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    googleServicesFile: `./firebase/${appEnv}/google-services.json`,
    // 사용하지 않는 권한은 라이브러리가 추가해도 최종 매니페스트에서 제거
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.READ_MEDIA_AUDIO',
      'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
      'com.google.android.gms.permission.AD_ID',
      'android.permission.ACCESS_ADSERVICES_AD_ID',
      'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
  },
  platforms: ['ios', 'android', 'web'],
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-apple-authentication',
    ['expo-secure-store', { faceIDPermission: false }],
    [
      'expo-image-picker',
      {
        cameraPermission,
        photosPermission,
        microphonePermission: false,
      },
    ],
    [
      'expo-media-library',
      {
        photosPermission,
        savePhotosPermission,
        granularPermissions: [],
      },
    ],
    [
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: googleIosUrlScheme },
    ],
    [
      '@react-native-kakao/core',
      {
        nativeAppKey: kakaoNativeAppKey,
        android: { authCodeHandlerActivity: true },
        ios: { handleKakaoOpenUrl: true },
      },
    ],
    [
      'expo-build-properties',
      {
        ios: { enableSceneSupport: true, useFrameworks: 'dynamic' },
        android: {
          extraMavenRepos: [
            'https://devrepo.kakao.com/nexus/content/groups/public/',
          ],
        },
      },
    ],
    [
      'expo-splash-screen',
      {
        // 빈 화면에서 시작하는 Lottie 스플래시와 이어지도록 로고를 비운다. image를 빼면 Android 빌드가 없는 로고 파일을 참조한다.
        backgroundColor: '#FFFFFF',
        image: './assets/images/splash-blank.png',
        imageWidth: 120,
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/images/notification-icon.png',
        color: '#73CEFF',
        defaultChannel: 'default',
      },
    ],
    '@react-native-firebase/app',
    ['@react-native-firebase/analytics', { ios: { withoutAdIdSupport: true } }],
    [
      '@sentry/react-native/expo',
      {
        url: 'https://sentry.io/',
        organization: 'billit-c4',
        project: 'billit-mobile',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: false,
  },
  extra: {
    appEnv,
    googleWebClientId,
    googleIosClientId,
    kakaoNativeAppKey,
    ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
  },
  runtimeVersion: {
    policy: 'fingerprint',
  },
  ...(easProjectId
    ? {
        updates: {
          url: `https://u.expo.dev/${easProjectId}`,
        },
      }
    : {}),
};

export default config;
