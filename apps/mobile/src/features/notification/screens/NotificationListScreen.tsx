import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { NotificationCard } from '@/features/notification/components/NotificationCard';
import { NotificationCardSkeleton } from '@/features/notification/components/NotificationCardSkeleton';
import { useNotificationsQuery } from '@/features/notification/hooks/useNotificationsQuery';
import { useReadAllNotificationsMutation } from '@/features/notification/hooks/useReadAllNotificationsMutation';
import { useReadNotificationMutation } from '@/features/notification/hooks/useReadNotificationMutation';
import { useUnreadNotificationCountQuery } from '@/features/notification/hooks/useUnreadNotificationCountQuery';
import { getNotificationDestination } from '@/features/notification/notificationDestination';
import type { Notification } from '@/features/notification/notificationSchema';
import { useRefetchOnScreenFocus } from '@/shared/hooks/useRefetchOnScreenFocus';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

const SKELETON_KEYS = ['card-1', 'card-2', 'card-3', 'card-4'] as const;
const EMPTY_MESSAGE =
  '아직 받은 알림이 없어요.\n30일이 지난 알림은 자동 삭제돼요.';
const LOAD_FAILED_MESSAGE = '알림을 불러오지 못했어요.';
// 헤더 44 + 모두 읽음 46 + 목록 위 여백 12
const LIST_TOP_OFFSET = 102;

function handlePressBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/trips');
}

function getNotificationKey(notification: Notification) {
  return notification.notificationId;
}

export function NotificationListScreen() {
  const insets = useSafeAreaInsets();
  const notificationsQuery = useNotificationsQuery();
  const unreadCountQuery = useUnreadNotificationCountQuery();
  const { read } = useReadNotificationMutation();
  const { readAll } = useReadAllNotificationsMutation();
  const [isManualRefresh, setIsManualRefresh] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(
    null,
  );
  const isNavigatingRef = useRef(false);
  const notifications = notificationsQuery.data;
  const isAllRead = unreadCountQuery.data === 0;
  const isSkeletonVisible = useSkeletonVisible(notificationsQuery.isPending);

  useRefetchOnScreenFocus(refetchAll);
  useFocusEffect(
    useCallback(() => {
      isNavigatingRef.current = false;
    }, []),
  );

  function refetchAll() {
    return Promise.all([
      notificationsQuery.refetch(),
      unreadCountQuery.refetch(),
    ]);
  }

  function handleRefresh() {
    setIsManualRefresh(true);
    void refetchAll().finally(() => setIsManualRefresh(false));
  }

  function handlePressRetry() {
    void refetchAll();
  }

  function handlePressReadAll() {
    readAll();
  }

  function handlePressNotification(notification: Notification) {
    if (isNavigatingRef.current) return;
    read(notification);
    const destination = getNotificationDestination(notification);
    if (destination?.kind === 'screen') {
      isNavigatingRef.current = true;
      router.push(destination.href);
    } else if (destination?.kind === 'toast') {
      setToast((current) => ({
        id: (current?.id ?? 0) + 1,
        message: destination.message,
      }));
    }
  }

  function handleDismissToast() {
    setToast(null);
  }

  function handleEndReached() {
    if (
      notificationsQuery.hasNextPage &&
      !notificationsQuery.isFetchingNextPage &&
      !notificationsQuery.isFetchNextPageError
    )
      void notificationsQuery.fetchNextPage();
  }

  function handlePressRetryNextPage() {
    void notificationsQuery.fetchNextPage();
  }

  function renderNotification({ item }: { item: Notification }) {
    return (
      <NotificationCard
        notification={item}
        now={notificationsQuery.dataUpdatedAt}
        onPress={handlePressNotification}
      />
    );
  }

  function renderFooter() {
    if (notificationsQuery.isFetchingNextPage)
      return (
        <ActivityIndicator
          className="py-16"
          color={COLORS['action-primary-background']}
        />
      );
    if (notificationsQuery.isFetchNextPageError)
      return (
        <Button
          label="다시 시도"
          variant="inline"
          onPress={handlePressRetryNextPage}
          className="self-center"
        />
      );
    return null;
  }

  function renderBody() {
    if (notificationsQuery.isPending || isSkeletonVisible) {
      return isSkeletonVisible ? (
        <View
          accessibilityLabel="알림을 불러오는 중"
          accessibilityRole="progressbar"
          className="gap-10 px-24 pt-12"
        >
          {SKELETON_KEYS.map((key) => (
            <NotificationCardSkeleton key={key} />
          ))}
        </View>
      ) : null;
    }
    if (!notifications) {
      return (
        <View
          className="flex-1 items-center justify-center gap-12 px-24"
          style={{ paddingBottom: LIST_TOP_OFFSET + insets.top }}
        >
          <Text className="text-label-1 text-primary text-center font-medium">
            {LOAD_FAILED_MESSAGE}
          </Text>
          <Button
            label="다시 시도"
            variant="inline"
            onPress={handlePressRetry}
            className="self-center"
          />
        </View>
      );
    }
    return (
      <FlatList
        data={notifications}
        keyExtractor={getNotificationKey}
        renderItem={renderNotification}
        onEndReached={handleEndReached}
        className="flex-1"
        contentContainerClassName="grow gap-10 px-24 pt-12"
        contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefresh}
            onRefresh={handleRefresh}
          />
        }
        ListEmptyComponent={
          // 목록 영역이 아니라 화면 전체의 가운데에 오도록 위쪽 높이만큼 아래를 채운다.
          <View
            className="flex-1 items-center justify-center"
            style={{ paddingBottom: LIST_TOP_OFFSET + insets.top }}
          >
            <Text className="text-label-1 text-primary text-center font-medium">
              {EMPTY_MESSAGE}
            </Text>
          </View>
        }
        ListFooterComponent={renderFooter()}
      />
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="bg-gray-1 flex-1">
      <NavigationHeader title="알림함" onPressBack={handlePressBack} />
      <View className="items-end px-14">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="모두 읽음"
          accessibilityState={{ disabled: isAllRead }}
          onPress={handlePressReadAll}
          className="p-10"
        >
          <Text
            className={`text-headline-1 font-semibold ${isAllRead ? 'text-gray-6' : 'text-sky-70'}`}
          >
            모두 읽음
          </Text>
        </Pressable>
      </View>
      <View className="flex-1">{renderBody()}</View>
      {toast ? (
        <Toast
          key={toast.id}
          message={toast.message}
          backgroundColor={COLORS.white}
          onDismiss={handleDismissToast}
        />
      ) : null}
    </SafeAreaView>
  );
}
