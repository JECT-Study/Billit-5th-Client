/** @jest-environment node */
import * as deleteAccountPage from '@/app/support/delete-account/page';
import * as supportPage from '@/app/support/page';
import { getSupportHtml } from '@/lib/support';

const supportHtml = getSupportHtml('support');
const deleteAccountHtml = getSupportHtml('delete-account');

it.each([
  ['/support', supportPage, '고객지원 | Billit'],
  ['/support/delete-account', deleteAccountPage, '회원탈퇴 안내 | Billit'],
])('%s는 빌드할 때 만들고 탭 제목을 정한다', (_, page, title) => {
  expect(page.dynamic).toBe('force-static');
  expect(page.metadata.title).toBe(title);
});

it.each([
  [
    '고객지원',
    supportHtml,
    '<h1>Billit 고객지원</h1>',
    '비회원 닉네임 변경·삭제',
  ],
  [
    '회원탈퇴 안내',
    deleteAccountHtml,
    '<h1>회원 탈퇴 및 계정 삭제</h1>',
    '앱에서 탈퇴하기 어려운 경우',
  ],
])('%s 본문을 h1 하나로 보여준다', (_, html, heading, section) => {
  expect(html).toContain(heading);
  expect(html).toContain(section);
  expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
});

it('고객지원의 내부 링크는 상대 경로다', () => {
  expect(supportHtml).toContain('href="/support/delete-account"');
  expect(supportHtml).toContain('href="/terms/privacy"');
  expect(supportHtml).toContain('href="/terms/terms"');
  expect(supportHtml + deleteAccountHtml).not.toContain('https://billit.kr');
});
