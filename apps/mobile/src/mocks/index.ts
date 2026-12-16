import { enableExpenseApiMocking } from '@/mocks/expenseApiMock';
import { enableNotificationApiMocking } from '@/mocks/notificationApiMock';
import { enableSettlementApiMocking } from '@/mocks/settlementApiMock';
import { enableTripApiMocking } from '@/mocks/tripApiMock';
import { enableTripInvitationApiMocking } from '@/mocks/tripInvitationApiMock';
import { enableUserApiMocking } from '@/mocks/userApiMock';

/** 개발 환경에서 사용할 API 목을 한곳에서 등록한다. */
export function enableMocking() {
  enableTripApiMocking();
  enableTripInvitationApiMocking();
  enableExpenseApiMocking();
  enableSettlementApiMocking();
  enableNotificationApiMocking();
  enableUserApiMocking();
}
