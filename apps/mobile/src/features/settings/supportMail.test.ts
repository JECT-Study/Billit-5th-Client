import * as Clipboard from 'expo-clipboard';
import { Linking } from 'react-native';

import {
  buildSupportMailUrl,
  copySupportEmail,
  openSupportMail,
  SUPPORT_EMAIL,
} from './supportMail';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.2.3' } },
}));

jest.mock('expo-device', () => ({
  __esModule: true,
  osName: 'iOS',
  osVersion: '18.1',
}));

jest.mock('expo-clipboard', () => ({
  __esModule: true,
  setStringAsync: jest.fn(),
}));

const DEVICE_INFO = { appVersion: '1.2.3', osName: 'Android', osVersion: '15' };

function parseMailUrl(url: string) {
  const [address, query = ''] = url.replace(/^mailto:/, '').split('?');
  const params: Record<string, string> = {};
  for (const pair of query.split('&')) {
    const [key, value = ''] = pair.split('=');
    params[key] = decodeURIComponent(value);
  }
  return { address, subject: params.subject, body: params.body, query };
}

beforeEach(() => {
  jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  jest.mocked(Clipboard.setStringAsync).mockResolvedValue(true);
});
afterEach(() => jest.restoreAllMocks());

describe('buildSupportMailUrl', () => {
  it('문의 및 신고 메일의 수신자, 제목, 본문을 채운다', () => {
    const mail = parseMailUrl(buildSupportMailUrl('inquiry', DEVICE_INFO));

    expect(mail.address).toBe(SUPPORT_EMAIL);
    expect(mail.subject).toBe('[BILLIT] 문의 및 신고');
    expect(mail.body).toBe(
      [
        '■ 신고 대상(닉네임 또는 콘텐츠):',
        '■ 여행명(필요한 경우):',
        '■ 발생 시점과 문제 내용:',
        '■ 요청 사항(예: 콘텐츠 노출 중단, 계정 이용 제한 검토):',
        '',
        '※ 비밀번호·인증번호·영수증 원본은 보내지 마세요.',
      ].join('\r\n'),
    );
  });

  it('버그 제보 메일의 수신자, 제목, 본문을 채운다', () => {
    const mail = parseMailUrl(buildSupportMailUrl('bugReport', DEVICE_INFO));

    expect(mail.address).toBe(SUPPORT_EMAIL);
    expect(mail.subject).toBe('[BILLIT] 버그 제보');
    expect(mail.body).toBe(
      [
        '■ 여행명(필요한 경우):',
        '■ 발생 시점과 문제 내용:',
        '■ 요청 사항:',
        '',
        '※ 비밀번호·인증번호·영수증 원본은 보내지 마세요.',
        '---',
        '앱 버전: 1.2.3 / OS: Android 15',
      ].join('\r\n'),
    );
  });

  it('문의 및 신고 메일에는 앱·OS 정보를 넣지 않는다', () => {
    const mail = parseMailUrl(buildSupportMailUrl('inquiry', DEVICE_INFO));

    expect(mail.body).not.toContain('앱 버전');
    expect(mail.body).not.toContain('OS:');
  });

  it('앱·OS 정보가 없으면 알 수 없음으로 표시한다', () => {
    const mail = parseMailUrl(buildSupportMailUrl('bugReport', {}));

    expect(mail.body).toContain('앱 버전: 알 수 없음 / OS: 알 수 없음');
  });

  it('OS 이름이나 버전 중 하나만 있으면 있는 값만 표시한다', () => {
    const mail = parseMailUrl(
      buildSupportMailUrl('bugReport', {
        appVersion: ' ',
        osName: 'iOS',
        osVersion: null,
      }),
    );

    expect(mail.body).toContain('앱 버전: 알 수 없음 / OS: iOS');
  });

  it('한글, 공백, 줄바꿈을 퍼센트 인코딩한다', () => {
    const { query } = parseMailUrl(buildSupportMailUrl('inquiry', DEVICE_INFO));

    expect(query).toContain(
      `subject=${encodeURIComponent('[BILLIT] 문의 및 신고')}`,
    );
    expect(query).toContain('%20');
    expect(query).toContain('%0D%0A');
    expect(query).not.toContain('+');
    expect(query).not.toMatch(/[\s가-힣]/);
  });
});

describe('openSupportMail', () => {
  it('기기 정보를 넣은 메일 작성 화면을 열고 true를 반환한다', async () => {
    await expect(openSupportMail('bugReport')).resolves.toBe(true);

    const url = jest.mocked(Linking.openURL).mock.calls[0][0];
    expect(parseMailUrl(url).body).toContain('앱 버전: 1.2.3 / OS: iOS 18.1');
  });

  it('메일 앱을 열지 못하면 false를 반환한다', async () => {
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('실패'));

    await expect(openSupportMail('inquiry')).resolves.toBe(false);
  });
});

describe('copySupportEmail', () => {
  it('메일 주소를 복사하고 true를 반환한다', async () => {
    await expect(copySupportEmail()).resolves.toBe(true);
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(SUPPORT_EMAIL);
  });

  it('복사하지 못하면 false를 반환한다', async () => {
    jest.mocked(Clipboard.setStringAsync).mockRejectedValue(new Error('실패'));

    await expect(copySupportEmail()).resolves.toBe(false);
  });
});
