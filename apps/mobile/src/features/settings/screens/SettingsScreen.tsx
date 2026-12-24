import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLogoutMutation } from '@/features/auth/hooks/useLogoutMutation';
import { NotificationLogoHeader } from '@/features/notification/components/NotificationLogoHeader';
import { NotificationPermissionBanner } from '@/features/notification/components/NotificationPermissionBanner';
import { canChangeProfileImage } from '@/features/settings/canChangeProfileImage';
import { NotificationSettingsSection } from '@/features/settings/components/NotificationSettingsSection';
import { SettingsMenuRow } from '@/features/settings/components/SettingsMenuRow';
import { SettingsMenuSection } from '@/features/settings/components/SettingsMenuSection';
import { SettingsProfileCard } from '@/features/settings/components/SettingsProfileCard';
import { SupportMailSection } from '@/features/settings/components/SupportMailSection';
import { useMyProfileQuery } from '@/features/settings/hooks/useMyProfileQuery';
import { useProfileImageChange } from '@/features/settings/hooks/useProfileImageChange';
import { formatAppVersion } from '@/features/settings/settingsDisplay';
import { CameraPermissionDialog } from '@/shared/ui/CameraPermissionDialog';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import {
  ListUlIcon,
  ProfileIcon,
  ReceiptIcon,
  RoundHeartBrokenIcon,
  WonIcon,
} from '@/shared/ui/icons';
import { ImageSourceDialog } from '@/shared/ui/ImageSourceDialog';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';

type ToastState = { message: string; variant: 'standard' | 'compact' };

export function SettingsScreen() {
  const profileQuery = useMyProfileQuery();
  const logoutMutation = useLogoutMutation();
  const [isLogoutDialogVisible, setIsLogoutDialogVisible] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const profileImage = useProfileImageChange(handleShowToast);
  const appVersion = formatAppVersion(Constants.expoConfig?.version);

  function handleShowToast(message: string) {
    setToast({ message, variant: 'standard' });
  }

  function handleShowCompactToast(message: string) {
    setToast({ message, variant: 'compact' });
  }

  function handlePressTripList() {
    router.push('/my/trips');
  }

  function handlePressSettlements() {
    router.navigate('/settlements');
  }

  function handlePressExchangeRate() {
    router.push('/my/exchange-rate');
  }

  function handlePressLogout() {
    setIsLogoutDialogVisible(true);
  }

  function handleCancelLogout() {
    setIsLogoutDialogVisible(false);
  }

  function handleConfirmLogout() {
    if (logoutMutation.isPending) return;
    logoutMutation.mutate(undefined, {
      onSettled: () => setIsLogoutDialogVisible(false),
    });
  }

  function handlePressOptionalConsents() {
    router.push('/my/consents');
  }

  function handlePressWithdrawal() {
    router.push('/my/withdrawal');
  }

  function handleDismissToast() {
    setToast(null);
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NotificationLogoHeader />
      <NotificationPermissionBanner />
      <ScrollView contentContainerClassName="pb-40 pt-20">
        <SettingsProfileCard
          profile={profileQuery.data}
          onPressAvatar={
            canChangeProfileImage() ? profileImage.handleOpen : undefined
          }
          isAvatarDisabled={profileImage.isBusy}
          isAvatarUploading={profileImage.isUploading}
        />
        <View className="bg-gray-2 mt-16 h-6" />
        <View className="gap-24 px-24 pt-36">
          <SettingsMenuSection title="내 공간">
            <SettingsMenuRow
              label="여행 목록 관리"
              icon={ListUlIcon}
              onPress={handlePressTripList}
            />
            <SettingsMenuRow
              label="내 정산내역"
              icon={ReceiptIcon}
              onPress={handlePressSettlements}
            />
            <SettingsMenuRow
              label="내 환율 관리"
              icon={WonIcon}
              onPress={handlePressExchangeRate}
            />
          </SettingsMenuSection>
          <NotificationSettingsSection onShowToast={handleShowToast} />
          <SupportMailSection onShowToast={handleShowCompactToast} />
          <SettingsMenuSection title="계정 관리">
            <SettingsMenuRow
              label="선택 동의 관리"
              icon={ProfileIcon}
              onPress={handlePressOptionalConsents}
            />
            <SettingsMenuRow
              label="로그아웃"
              icon={ProfileIcon}
              onPress={handlePressLogout}
              isDisabled={logoutMutation.isPending}
            />
            <SettingsMenuRow
              label="회원탈퇴"
              icon={RoundHeartBrokenIcon}
              onPress={handlePressWithdrawal}
            />
          </SettingsMenuSection>
        </View>
        {appVersion ? (
          <Text className="text-gray-4 text-caption-1 mt-24 px-24 font-semibold">
            {appVersion}
          </Text>
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={isLogoutDialogVisible}
        title="Billit에서 로그아웃할까요?"
        description="언제든 다시 로그인해 사용할 수 있어요."
        cancelLabel="취소"
        confirmLabel="로그아웃"
        onCancel={handleCancelLogout}
        onConfirm={handleConfirmLogout}
        isConfirming={logoutMutation.isPending}
      />
      <ImageSourceDialog {...profileImage.sourceDialog} />
      <CameraPermissionDialog {...profileImage.permissionDialog} />

      {toast ? (
        <Toast
          variant={toast.variant}
          message={toast.message}
          onDismiss={handleDismissToast}
        />
      ) : null}
    </SafeAreaView>
  );
}
