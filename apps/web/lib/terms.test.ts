/** @jest-environment node */
import {
  dynamicParams,
  generateStaticParams,
} from '@/app/terms/[...path]/page';
import { getTermsPage, getTermsPaths } from '@/lib/terms';
import nextConfig from '@/next.config';

const DOCUMENT_PATHS = [
  'terms/v1',
  'privacy/v1',
  'ocr/v1',
  'usage_analytics/v1/collection',
  'usage_analytics/v1/overseas-transfer',
  'error_analytics/v1/collection',
  'error_analytics/v1/overseas-transfer',
];
const INDEX_PATHS = ['usage_analytics/v1', 'error_analytics/v1'];

it('약관 7종과 나뉜 문서의 목록 페이지만 빌드할 때 만든다', () => {
  const paths = generateStaticParams().map(({ path }) => path.join('/'));

  expect(paths.sort()).toEqual([...DOCUMENT_PATHS, ...INDEX_PATHS].sort());
  expect(dynamicParams).toBe(false);
});

it.each(DOCUMENT_PATHS)('/terms/%s 본문을 보여준다', (path) => {
  const page = getTermsPage(path.split('/'));

  expect(page).toMatchObject({
    type: 'document',
    html: expect.stringContaining('<h1>'),
  });
  expect(JSON.stringify(page)).not.toContain('임시 본문');
});

it('문서 이름이 없으면 두 문서의 링크를 보여준다', () => {
  expect(getTermsPage(['usage_analytics', 'v1'])).toEqual({
    type: 'index',
    title: '앱 이용 통계 분석',
    links: [
      {
        href: '/terms/usage_analytics/v1/collection',
        title: '앱 이용 통계 분석 개인정보 수집·이용 동의',
      },
      {
        href: '/terms/usage_analytics/v1/overseas-transfer',
        title: '앱 이용 통계 분석 개인정보 국외 이전 동의',
      },
    ],
  });
});

it.each([
  'marketing/v1',
  'ocr/v99',
  'ocr/v1/collection',
  'usage_analytics/v1/unknown',
  'ocr/../privacy/v1',
])('정의되지 않은 /terms/%s는 없는 페이지다', (path) => {
  expect(getTermsPage(path.split('/'))).toBeNull();
});

it('표는 좁은 화면에서 가로로 넘길 수 있게 감싼다', () => {
  const page = getTermsPage(['privacy', 'v1']);

  expect(page).toMatchObject({
    html: expect.stringContaining('<div class="terms-table"><table>'),
  });
});

it('버전을 뺀 주소를 실제로 있는 현재 버전으로 임시 리다이렉트한다', async () => {
  const redirects = (await nextConfig.redirects?.()) ?? [];
  const paths = getTermsPaths().map((path) => `/terms/${path.join('/')}`);

  expect(
    Object.fromEntries(
      redirects.map(({ source, destination }) => [source, destination]),
    ),
  ).toEqual({
    '/terms/terms': '/terms/terms/v1',
    '/terms/privacy': '/terms/privacy/v1',
    '/terms/ocr': '/terms/ocr/v1',
    '/terms/usage_analytics': '/terms/usage_analytics/v1',
    '/terms/usage_analytics/collection': '/terms/usage_analytics/v1/collection',
    '/terms/usage_analytics/overseas-transfer':
      '/terms/usage_analytics/v1/overseas-transfer',
    '/terms/error_analytics': '/terms/error_analytics/v1',
    '/terms/error_analytics/collection': '/terms/error_analytics/v1/collection',
    '/terms/error_analytics/overseas-transfer':
      '/terms/error_analytics/v1/overseas-transfer',
  });
  redirects.forEach((redirect) => {
    expect(redirect).toMatchObject({ permanent: false });
    expect(paths).toContain(redirect.destination);
  });
});
