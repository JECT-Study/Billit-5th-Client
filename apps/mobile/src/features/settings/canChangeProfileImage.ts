import * as Updates from 'expo-updates';

// 프로필 이미지 변경은 개발 서버와 preview 빌드에서만 제공한다.
export function canChangeProfileImage() {
  return __DEV__ || Updates.channel === 'preview';
}
