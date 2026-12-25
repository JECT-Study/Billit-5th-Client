# 04. 아키텍처

## 전체 구성

```mermaid
flowchart LR
  subgraph FE[Billit-5th-Client]
    M[앱<br/>Expo]
    W[웹<br/>Next.js]
  end
  M -- HTTPS --> API[Billit 서버]
  W -- 같은 도메인 /api --> API
  M -. 업데이트 .-> EAS[EAS Update]
  M -. 오류, 통계 .-> MON[Sentry, Firebase Analytics]
```

- 웹은 서버와 같은 도메인에서 서비스되고, `/api` 요청은 서버로 전달됩니다. 그래서 웹에는 API 주소를 따로 넣지 않습니다.

## 모노레포

pnpm workspace와 Turborepo로 앱, 웹, 공용 패키지를 한 저장소에서 관리합니다.

| 경로                  | 역할                                                            |
| --------------------- | --------------------------------------------------------------- |
| `apps/mobile`         | Expo 앱                                                         |
| `apps/web`            | Next.js 웹                                                      |
| `packages/api`        | Axios 클라이언트 생성 함수, 토큰 저장소 타입, 웹용 API Provider |
| `packages/config`     | 공용 tsconfig, ESLint, Tailwind 프리셋                          |
| `packages/fonts`      | Billit Sans 폰트                                                |
| `packages/store`      | Zustand 세션 스토어 (현재 앱 코드에서 쓰지 않음)                |
| `packages/validators` | 공용 zod 스키마 (현재 앱 코드에서 쓰지 않음)                    |

## 앱 폴더 구조

```
apps/mobile/
├─ app/                 라우트 파일. 화면 컴포넌트를 불러오기만 함
└─ src/
   ├─ features/         기능별 코드
   │  └─ <기능>/
   │     ├─ screens/      화면
   │     ├─ components/   기능 전용 컴포넌트
   │     ├─ hooks/        쿼리, 뮤테이션, 화면 로직
   │     ├─ services/     API 호출, 저장소
   │     └─ *Schema.ts    응답과 입력 검증(zod)
   ├─ shared/           여러 기능이 쓰는 UI 컴포넌트, 훅
   ├─ lib/              API 클라이언트, QueryClient, 분석, 오류 수집, 푸시
   ├─ mocks/            개발용 API mock
   └─ theme/            디자인 토큰
```

기능 폴더: `auth`, `trip`, `expense`, `exchangeRate`, `settlement`, `notification`, `settings`, `quick-entry`

## 상태 관리

| 상태                  | 두는 곳                                                            |
| --------------------- | ------------------------------------------------------------------ |
| 서버 데이터           | TanStack Query 캐시. 기능마다 쿼리 키 파일(`*Keys.ts`)을 둠        |
| 여러 단계에 걸친 입력 | 해당 흐름의 React Context (지출 등록, 지출 수정, 정산 준비)        |
| 폼                    | react-hook-form 또는 화면 상태                                     |
| 기기에 남길 값        | 토큰은 `expo-secure-store`, 그 밖의 설정과 진행 상태는 기기 저장소 |

## 인증 흐름

```mermaid
sequenceDiagram
  participant App as 앱
  participant SDK as 소셜 SDK
  participant API as 서버
  App->>SDK: 로그인 요청
  SDK-->>App: ID 토큰
  App->>API: 소셜 로그인
  API-->>App: 회원 토큰 또는 가입 필요
  App->>API: API 요청 (Authorization 헤더)
  API-->>App: 401
  App->>API: 토큰 갱신 후 다시 요청
```

- 요청 용도별로 클라이언트를 나눕니다: 회원용, 토큰 없는 요청용, 가입 전용
- 갱신까지 실패하면 저장된 토큰을 지우고 로그인 화면으로 보냅니다.
