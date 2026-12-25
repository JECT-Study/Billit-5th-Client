# 05. 기술 스택

버전은 `develop`의 `package.json` 기준입니다.

## 공통

| 기술                   | 버전           | 쓰는 곳                 |
| ---------------------- | -------------- | ----------------------- |
| TypeScript             | 앱 6.0, 웹 5.9 | 전체                    |
| React                  | 19.2.3 (고정)  | 앱, 웹                  |
| pnpm, Turborepo        | pnpm 12        | 워크스페이스, 작업 실행 |
| Axios                  | 1.x            | API 호출                |
| TanStack Query         | 5.x            | 서버 데이터 캐시        |
| zod                    | 4.x            | API 응답과 입력 검증    |
| react-hook-form        | 7.x            | 입력 폼                 |
| ESLint, Prettier, Jest |                | 검사, 테스트            |

## 앱

| 기술                                                | 버전      | 쓰는 곳                   |
| --------------------------------------------------- | --------- | ------------------------- |
| Expo SDK                                            | 57        | 앱 전체, dev client       |
| React Native                                        | 0.86      |                           |
| Expo Router                                         | 57        | 파일 기반 라우팅          |
| NativeWind                                          | 4.2.7     | Tailwind 방식 스타일      |
| Reanimated, Gesture Handler                         | 4.5, 2.32 | 애니메이션, 스와이프      |
| Lottie                                              | 7.3       | 애니메이션 리소스         |
| expo-secure-store                                   |           | 토큰 저장                 |
| expo-image-picker, image-manipulator                |           | 영수증, 프로필 사진       |
| react-native-view-shot, expo-sharing, media-library |           | 정산서 이미지 저장과 공유 |
| expo-notifications                                  |           | 푸시 알림                 |
| expo-updates                                        |           | OTA 업데이트              |
| Google Sign-In, Kakao SDK, Apple Authentication     |           | 소셜 로그인               |
| Firebase Analytics                                  | 27        | 사용 통계                 |
| Sentry                                              | 7.11      | 오류 수집                 |
| MSW                                                 | 2.x       | 테스트용 API mock         |

## 웹

| 기술         | 버전                          | 쓰는 곳                        |
| ------------ | ----------------------------- | ------------------------------ |
| Next.js      | 16.4 (App Router, standalone) | 웹 전체                        |
| Tailwind CSS | 3.x                           | 스타일                         |
| marked       | 18                            | 약관, 고객지원 마크다운 렌더링 |

## 빌드와 배포

| 기술                      | 쓰는 곳                   |
| ------------------------- | ------------------------- |
| GitHub Actions            | CI, 웹 배포, OTA 실행     |
| EAS Build, Submit, Update | 앱 빌드, 스토어 제출, OTA |
| Docker                    | 웹 컨테이너 이미지        |

## 디자인 리소스

- 색상, 글꼴 같은 디자인 토큰은 `src/theme/tokens.json`에서 `theme.generated.ts`로 만듭니다 (`pnpm --filter @billit/mobile tokens:build`).
- 아이콘은 Figma에서 받아 컴포넌트로 만듭니다 (`icons:sync`, `icons:build`).
