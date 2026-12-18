// 여행방 ID 같은 식별값이 나가지 않도록 이 목록에 있는 경로만 Sentry로 보낸다.
// API를 추가하면 여기에도 추가한다. 빠뜨리면 경로 없이 전송된다.
const API_ROUTE_TEMPLATES = [
  '/api/v1/auth/logout',
  '/api/v1/auth/social-logins',
  '/api/v1/auth/token-refreshes',
  '/api/v1/me',
  '/api/v1/me/notification-settings',
  '/api/v1/me/notifications',
  '/api/v1/me/notifications/read',
  '/api/v1/me/notifications/unread-count',
  '/api/v1/me/notifications/:notificationId/read',
  '/api/v1/me/optional-consents',
  '/api/v1/me/profile-image',
  '/api/v1/me/push-token',
  '/api/v1/me/registration',
  '/api/v1/me/settlement-statements',
  '/api/v1/me/settlement-statements/:settlementId',
  '/api/v1/me/withdrawal',
  '/api/v1/me/withdrawal-preview',
  '/api/v1/reference-exchange-rates',
  '/api/v1/trip-invitations',
  '/api/v1/trip-memberships',
  '/api/v1/trips',
  '/api/v1/trips/:tripId',
  '/api/v1/trips/:tripId/confirm',
  '/api/v1/trips/:tripId/exchange-rates',
  '/api/v1/trips/:tripId/exchange-rates/:exchangeRateId',
  '/api/v1/trips/:tripId/expenses',
  '/api/v1/trips/:tripId/expenses/:expenseId',
  '/api/v1/trips/:tripId/expenses/:expenseId/edit-lock',
  '/api/v1/trips/:tripId/guests',
  '/api/v1/trips/:tripId/guests/:tripMemberId',
  '/api/v1/trips/:tripId/invitation',
  '/api/v1/trips/:tripId/leave',
  '/api/v1/trips/:tripId/leave-preview',
  '/api/v1/trips/:tripId/receipt-recognitions',
  '/api/v1/trips/:tripId/settlements',
  '/api/v1/trips/:tripId/settlements/:settlementId',
  '/api/v1/trips/:tripId/settlements/:settlementId/cancel',
  '/api/v1/trips/:tripId/settlements/:settlementId/confirm',
  '/api/v1/trips/:tripId/settlements/:settlementId/preparation',
  '/api/v1/trips/:tripId/settlements/:settlementId/preparation-lock',
  '/api/v1/trips/:tripId/settlements/:settlementId/previews',
  '/api/v1/trips/:tripId/settlements/:settlementId/statements/:tripMemberId',
  '/api/v1/trips/:tripId/settlements/:settlementId/transfers/:transferId/receipt-confirmation',
];

function isMatching(template: string, path: string) {
  const templateParts = template.split('/');
  const pathParts = path.split('/');
  return (
    templateParts.length === pathParts.length &&
    templateParts.every((part, index) =>
      part.startsWith(':')
        ? pathParts[index] !== ''
        : part === pathParts[index],
    )
  );
}

export function getApiRouteTemplate(url: string | undefined) {
  const path = url?.split(/[?#]/)[0];
  if (!path) return undefined;
  return API_ROUTE_TEMPLATES.find((template) => isMatching(template, path));
}
