import { useOpenPushNotification } from '@/features/notification/hooks/useOpenPushNotification';
import { useRefreshOnPushReceived } from '@/features/notification/hooks/useRefreshOnPushReceived';

type PushNotificationHandlerProps = {
  isInTabs: boolean;
};

// 알림 조회와 읽음 처리에 QueryClientProvider가 필요해 루트 레이아웃 훅이 아니라 컴포넌트로 둔다.
export function PushNotificationHandler({
  isInTabs,
}: PushNotificationHandlerProps) {
  useOpenPushNotification(isInTabs);
  useRefreshOnPushReceived();
  return null;
}
