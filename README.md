<img width="3840" height="1646" alt="공용 배너" src="https://github.com/user-attachments/assets/46d3e416-6efb-4cba-bd7e-690d7226c89f" />

<p align="center">
  <a href="https://billit.kr">Billit</a>
  <!-- 출시 후 스토어 링크 추가
  &nbsp;|&nbsp; <a href="APP_STORE_URL">App Store</a>
  &nbsp;|&nbsp; <a href="PLAY_STORE_URL">Google Play</a>
  -->
</p>

Billit은 해외여행에서 함께 쓴 돈을 기록하고 나누는 정산 앱입니다. 여러 통화와 결제 수단이 섞여도 환율을 적용해 누가 누구에게 얼마를 보내면 되는지 정리해 줍니다.

이 저장소는 Billit의 프론트엔드 모노레포로, iOS/Android 앱(Expo)과 웹(Next.js)을 함께 관리합니다.

## 프로젝트 소개

해외여행에서는 한 사람이 몰아서 결제하고 나중에 나누는 일이 많습니다. 그런데 현금, 카드, 트래블카드마다 적용되는 환율이 다르고 통화도 섞여 있어서, 정산할 때 계산기와 메모를 오가며 다시 계산해야 합니다.

Billit은 지출을 쓰는 순간 결제 수단과 환율까지 함께 기록해 두고, 여행이 끝나면 정산 결과를 바로 보여 주는 것을 목표로 만들었습니다.

## 주요 기능

|                                                         여행방                                                         |                                                         지출 등록                                                         |                                                         영수증 인식                                                         |                                                         정산                                                         |
| :--------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------: |
| <img src="https://github.com/user-attachments/assets/02b2fd8d-3826-4e54-8100-a62c222023ca" width="180" alt="여행방" /> | <img src="https://github.com/user-attachments/assets/cb7c7e20-6820-4eb4-b801-3b3b00bdf8b2" width="180" alt="지출 등록" /> | <img src="https://github.com/user-attachments/assets/2951d7cf-134f-41b4-80bc-480cbd4ef9b2" width="180" alt="영수증 인식" /> | <img src="https://github.com/user-attachments/assets/de466c64-eed7-43b6-822c-7958f793617e" width="180" alt="정산" /> |
|                            초대 링크나 코드로 일행을 모으고, 앱이 없는 일행은 게스트로 추가                            |                                현금, 카드, 트래블카드별로 기록하고 내가 환전한 환율을 적용                                |                                         영수증을 찍으면 금액과 항목을 자동으로 채움                                         |                             정산할 지출을 골라 미리 보고, 개인별 정산서를 이미지로 공유                              |


## 기술 스택

- **앱:** Expo, React Native, Expo Router, NativeWind
- **웹:** Next.js
- **공통:** TypeScript, TanStack Query, Axios, react-hook-form, zod, pnpm, Turborepo
- **배포:** GitHub Actions, EAS, Docker

자세한 버전 정보는 [docs/05-TECH-STACK.md](docs/05-TECH-STACK.md) 참고

## 구성

```mermaid
flowchart LR
  M[앱<br/>Expo] -- API --> S[Billit 서버]
  W[웹<br/>Next.js] -- /api --> S
```

- **앱:** 서비스 본체. iOS, Android
- **웹:** 랜딩, 초대 링크, 약관 페이지
- pnpm workspace와 Turborepo로 앱, 웹, 공용 패키지를 한 저장소에서 관리합니다.

## 문서

화면 구조, 아키텍처, 개발 환경, 배포 등 FE 문서는 [docs](docs/README.md)에 있습니다.


## 팀

| <img src="https://github.com/100dana.png" width="120" alt="100dana" /> | <img src="https://github.com/a1stj.png" width="120" alt="a1stj" /> |
| :----------------------------------------------------------------: | :--------------------------------------------------------------------: |
|                 [@100dana](https://github.com/100dana)                 |                 [@a1stj](https://github.com/a1stj)                 |
|                              Frontend                              |                                Frontend                                |


- 서버: [Billit-5th-Server](https://github.com/JECT-Study/Billit-5th-Server)
- 인프라: [Billit-5th-Infra](https://github.com/JECT-Study/Billit-5th-Infra)
