import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OptionalConsentDialog } from '@/features/settings/components/OptionalConsentDialog';
import { OptionalConsentRow } from '@/features/settings/components/OptionalConsentRow';
import { SentryTestSection } from '@/features/settings/components/SentryTestSection';
import { useOptionalConsentSettings } from '@/features/settings/hooks/useOptionalConsentSettings';
import {
  findOptionalConsentItem,
  OPTIONAL_CONSENT_ITEMS,
} from '@/features/settings/optionalConsentItems';
import { Button } from '@/shared/ui/Button';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';

export function OptionalConsentsScreen() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const {
    consentsQuery,
    savingFields,
    dialogField,
    handleChange,
    handleAgreeDialog,
    handleCancelDialog,
  } = useOptionalConsentSettings(showToast);
  const consents = consentsQuery.data;
  const isLoadFailed = consentsQuery.isError && !consents;
  const dialogItem = dialogField
    ? (findOptionalConsentItem(dialogField) ?? null)
    : null;
  const toast = toastMessage ? (
    <Toast message={toastMessage} onDismiss={handleDismissToast} />
  ) : null;

  function showToast(message: string) {
    setToastMessage(message);
  }

  function handleDismissToast() {
    setToastMessage(null);
  }

  function handlePressBack() {
    router.back();
  }

  function handleRetry() {
    void consentsQuery.refetch();
  }

  function handleAgreeConsent() {
    void handleAgreeDialog();
  }

  function handleDialogError(message: string) {
    showToast(message);
  }

  return (
    <SafeAreaView className="bg-gray-1 flex-1">
      <NavigationHeader title="선택 동의 관리" onPressBack={handlePressBack} />
      <ScrollView contentContainerClassName="px-24 pb-40 pt-36">
        {isLoadFailed ? (
          <View className="items-start gap-12 px-6">
            <Text className="text-gray-6 text-label-1 font-medium">
              동의 설정을 불러오지 못했어요.
            </Text>
            <Button label="다시 시도" variant="inline" onPress={handleRetry} />
          </View>
        ) : (
          OPTIONAL_CONSENT_ITEMS.map((item) => (
            <OptionalConsentRow
              key={item.field}
              title={item.title}
              isOn={consents?.[item.field]}
              isSaving={savingFields.includes(item.field)}
              onChange={(isOn) => void handleChange(item.field, isOn)}
            />
          ))
        )}
        <SentryTestSection />
      </ScrollView>
      <OptionalConsentDialog
        item={dialogItem}
        toast={dialogItem ? toast : null}
        onCancel={handleCancelDialog}
        onAgree={handleAgreeConsent}
        onError={handleDialogError}
      />
      {dialogItem ? null : toast}
    </SafeAreaView>
  );
}
