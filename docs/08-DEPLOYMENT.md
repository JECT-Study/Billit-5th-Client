# 08. 배포

`develop`은 개발, `main`은 운영 기준입니다.

|     | develop 머지        | main 머지                                            |
| --- | ------------------- | ---------------------------------------------------- |
| 웹  | 개발 서버 자동 배포 | 개발에서 검증된 이미지를 승인 후 운영에 배포         |
| 앱  | preview 채널 OTA    | 운영 OTA는 수동 실행, 네이티브 변경은 새 빌드와 심사 |

## 웹 (`web-cd.yml`)

웹은 Next.js standalone 빌드를 Docker 이미지로 만들어 서버에 배포합니다. 빌드와 배포는 Billit-5th-Infra의 공통 워크플로를 호출합니다.

```mermaid
flowchart LR
  A[develop 머지] --> B[웹 검사] --> C[ARM64 이미지 빌드] --> D[개발 서버 배포]
  E[main 머지] --> F[검증된 이미지 찾기] --> G[승인] --> H[운영 배포]
```

- 웹, 공용 패키지, 의존성 파일이 바뀐 경우에만 실행됩니다.
- 운영은 다시 빌드하지 않고 개발에서 확인한 이미지를 그대로 씁니다.
- Actions에서 수동 실행할 수 있고, `action=rollback`으로 되돌립니다.
- 저장소 변수로 자동 배포를 켜고 끕니다.

로컬에서 이미지 확인:

```bash
docker build -f apps/web/Dockerfile -t billit-web .
docker run --rm -p 3000:3000 billit-web
curl http://localhost:3000/healthz
```

## 앱

### 빌드 프로파일 (`eas.json`)

| 프로파일                | 용도                       | OTA 채널    |
| ----------------------- | -------------------------- | ----------- |
| `development`           | dev client 개발 빌드       | development |
| `development-simulator` | iOS 시뮬레이터용 개발 빌드 | development |
| `preview`               | 내부 테스트 빌드           | preview     |
| `production`            | 스토어 빌드                | production  |

### OTA 업데이트

- 개발: `develop` 머지 시 `eas-update.yml`이 검사 후 preview 채널로 올립니다.
- 운영: Actions > eas-update-production에서 `main`을 골라 실행합니다. 검사 후 GitHub `production` Environment를 거쳐 올립니다.
- 긴급 수정: `main`에서 `hotfix/{issue}-{summary}` 브랜치를 만들어 병합하고 운영 OTA를 실행한 뒤 `develop`에도 반영합니다.
- 롤백: `apps/mobile`에서 `eas update:rollback`

### 주의할 점

- runtimeVersion이 fingerprint 방식이라, 네이티브 설정이 바뀐 업데이트는 기존 빌드에 적용되지 않습니다. 패키지, 권한, SDK 변경은 새 빌드와 심사가 필요합니다.
- OTA를 보낼 때 `app.config.ts`의 `version`은 바꾸지 않습니다.
- 스토어 인증서는 EAS에서 관리하고 저장소에 커밋하지 않습니다.
