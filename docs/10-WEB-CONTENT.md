# 10. 약관과 고객지원 페이지

## 위치

| 내용                 | 파일                                                  |
| -------------------- | ----------------------------------------------------- |
| 약관                 | `apps/web/content/terms/{종류}/{버전}.md`             |
| 통계, 오류 수집 동의 | `{종류}/{버전}/collection.md`, `overseas-transfer.md` |
| 고객지원             | `apps/web/content/support/support.md`                 |
| 회원탈퇴 안내        | `apps/web/content/support/delete-account.md`          |
| 현재 버전            | `apps/web/lib/termsVersions.ts`                       |

- 빌드할 때 정적 페이지로 만듭니다.
- 버전 없는 주소(예: `/terms/ocr`)는 현재 버전으로 임시 리다이렉트합니다.
- 앱은 `EXPO_PUBLIC_WEB_URL` 기준으로 이 페이지를 엽니다.

## 개정 절차

1. 기존 버전 파일은 고치지 않고 새 버전 파일(예: `v2.md`)을 추가합니다. 이미 동의한 회원이 동의 당시 본문을 볼 수 있어야 합니다.
2. `termsVersions.ts`의 현재 버전과 서버의 시행 버전을 함께 바꿉니다.
