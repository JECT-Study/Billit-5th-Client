import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Linking } from 'react-native';

export const SUPPORT_EMAIL = 'billitteam@gmail.com';

export type SupportMailType = 'bugReport' | 'inquiry';

export type SupportDeviceInfo = {
  appVersion?: string | null;
  osName?: string | null;
  osVersion?: string | null;
};

const UNKNOWN_VALUE = '알 수 없음';
const LINE_BREAK = '\r\n';
const SENSITIVE_INFO_NOTICE =
  '※ 비밀번호·인증번호·영수증 원본은 보내지 마세요.';

const MAIL_SUBJECTS: Record<SupportMailType, string> = {
  bugReport: '[BILLIT] 버그 제보',
  inquiry: '[BILLIT] 문의 및 신고',
};

const INQUIRY_BODY_LINES = [
  '■ 신고 대상(닉네임 또는 콘텐츠):',
  '■ 여행명(필요한 경우):',
  '■ 발생 시점과 문제 내용:',
  '■ 요청 사항(예: 콘텐츠 노출 중단, 계정 이용 제한 검토):',
  '',
  SENSITIVE_INFO_NOTICE,
];

const BUG_REPORT_BODY_LINES = [
  '■ 여행명(필요한 경우):',
  '■ 발생 시점과 문제 내용:',
  '■ 요청 사항:',
  '',
  SENSITIVE_INFO_NOTICE,
  '---',
];

function formatValue(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function formatDeviceLine({
  appVersion,
  osName,
  osVersion,
}: SupportDeviceInfo) {
  const os = [formatValue(osName), formatValue(osVersion)]
    .filter(Boolean)
    .join(' ');
  return `앱 버전: ${formatValue(appVersion) ?? UNKNOWN_VALUE} / OS: ${os || UNKNOWN_VALUE}`;
}

export function getSupportMailBody(
  type: SupportMailType,
  deviceInfo: SupportDeviceInfo,
) {
  const lines =
    type === 'bugReport'
      ? [...BUG_REPORT_BODY_LINES, formatDeviceLine(deviceInfo)]
      : INQUIRY_BODY_LINES;
  return lines.join(LINE_BREAK);
}

// URLSearchParams는 공백을 '+'로 바꾸는데, 일부 메일 앱이 이를 그대로 보여 주어 쓰지 않는다.
export function buildSupportMailUrl(
  type: SupportMailType,
  deviceInfo: SupportDeviceInfo,
) {
  const subject = encodeURIComponent(MAIL_SUBJECTS[type]);
  const body = encodeURIComponent(getSupportMailBody(type, deviceInfo));
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
}

function getDeviceInfo(): SupportDeviceInfo {
  return {
    appVersion: Constants.expoConfig?.version,
    osName: Device.osName,
    osVersion: Device.osVersion,
  };
}

// canOpenURL은 iOS LSApplicationQueriesSchemes 등 네이티브 설정이 있어야 정확해서, 바로 열고 실패를 처리한다.
export async function openSupportMail(type: SupportMailType) {
  try {
    await Linking.openURL(buildSupportMailUrl(type, getDeviceInfo()));
    return true;
  } catch {
    return false;
  }
}

export async function copySupportEmail() {
  try {
    return await Clipboard.setStringAsync(SUPPORT_EMAIL);
  } catch {
    return false;
  }
}
