# 09. 개발 환경

## 준비

Node.js 22.13 이상(`.nvmrc`), pnpm 12

```bash
corepack enable
corepack prepare pnpm@12.14.0 --activate
pnpm install
```

## 실행

```bash
pnpm dev              # 웹과 앱 함께
pnpm dev:web          # 웹 http://localhost:3000
pnpm dev:mobile       # 앱 (dev client)
pnpm dev:mobile:web   # 앱 웹 프리뷰 http://localhost:5173
```

앱은 소셜 로그인, 푸시, 분석 같은 네이티브 모듈을 쓰므로 Expo Go가 아니라 개발 빌드(dev client)로 실행합니다.

## 환경 변수

각 앱의 `.env.example`을 복사해 씁니다.

| 앱  | 변수                              | 내용                                                       |
| --- | --------------------------------- | ---------------------------------------------------------- |
| 앱  | `EXPO_PUBLIC_API_URL`             | API 주소                                                   |
| 앱  | `EXPO_PUBLIC_USE_MOCK_API`        | `true`면 개발 빌드에서 mock API 사용                       |
| 앱  | `EXPO_PUBLIC_WEB_URL`             | 약관 페이지를 여는 웹 주소                                 |
| 웹  | `API_PROXY_TARGET`                | 로컬에서 `/api`를 넘길 서버 (기본 `http://localhost:8080`) |
| 웹  | `APP_STORE_URL`, `PLAY_STORE_URL` | 스토어 버튼 주소. 비우면 버튼이 숨겨짐                     |
| 웹  | `SITE_URL`                        | 메타데이터 절대 주소의 기준                                |

`EXPO_PUBLIC_`이 붙은 값은 앱 번들에 들어가므로 비밀 값을 넣지 않습니다.

## CORS

- 웹은 같은 도메인에서 `/api`를 쓰므로 CORS가 필요 없습니다.
- Expo 웹 프리뷰(`localhost:5173`)만 로컬 서버의 CORS 허용이 필요합니다.

## 버전 고정

- React는 `19.2.3`으로 고정합니다. Expo SDK 57과 NativeWind 4.2.7이 이 버전을 기준으로 하고, 웹도 같은 버전을 씁니다.
- Expo SDK 58은 NativeWind 안정 버전이 아직 지원하지 않아 SDK 57을 씁니다.
