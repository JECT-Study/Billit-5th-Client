import { connection } from 'next/server';

// 빌드 때가 아니라 요청 때 읽어야 배포 환경의 스토어 주소가 들어감
export async function getStoreUrls() {
  await connection();
  return {
    appStoreUrl: process.env.APP_STORE_URL,
    playStoreUrl: process.env.PLAY_STORE_URL,
  };
}
