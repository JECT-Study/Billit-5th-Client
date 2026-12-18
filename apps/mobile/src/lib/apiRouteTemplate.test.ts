import { getApiRouteTemplate } from '@/lib/apiRouteTemplate';

it.each([
  ['/api/v1/trips?today=2026-12-16', '/api/v1/trips'],
  ['/api/v1/trips/9f3c', '/api/v1/trips/:tripId'],
  [
    '/api/v1/trips/9f3c/settlements/77/statements/member-1',
    '/api/v1/trips/:tripId/settlements/:settlementId/statements/:tripMemberId',
  ],
  [
    '/api/v1/me/notifications/unread-count',
    '/api/v1/me/notifications/unread-count',
  ],
  [
    '/api/v1/me/notifications/31/read',
    '/api/v1/me/notifications/:notificationId/read',
  ],
])('%s를 고정 경로로 바꾼다', (url, template) => {
  expect(getApiRouteTemplate(url)).toBe(template);
});

it.each([
  undefined,
  '',
  '/api/v1/trips/',
  '/api/v1/trips/9f3c/unknown',
  '/api/v2/trips/9f3c',
  'https://api.billit.kr/api/v1/trips/9f3c',
  'file:///var/mobile/receipt.jpg',
])('목록에 없는 주소 %p는 돌려주지 않는다', (url) => {
  expect(getApiRouteTemplate(url)).toBeUndefined();
});
