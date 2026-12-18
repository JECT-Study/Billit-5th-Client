import { View } from 'react-native';

import { SignupAgreementRow } from '@/features/auth/components/SignupAgreementRow';
import type { AnalyticsConsent } from '@/features/auth/signupDraft';
import { Text } from '@/shared/ui/Text';

type AnalyticsConsentCardProps = {
  title: string;
  provider: string;
  description: string;
  consent: AnalyticsConsent;
  onToggleConsent: (field: keyof AnalyticsConsent) => void;
  onPressCollectionDetail: () => void;
  onPressOverseasTransferDetail: () => void;
};

export function AnalyticsConsentCard({
  title,
  provider,
  description,
  consent,
  onToggleConsent,
  onPressCollectionDetail,
  onPressOverseasTransferDetail,
}: AnalyticsConsentCardProps) {
  function handleToggleCollection() {
    onToggleConsent('isCollectionAgreed');
  }

  function handleToggleOverseasTransfer() {
    onToggleConsent('isOverseasTransferAgreed');
  }

  function handlePressCollectionDetail() {
    onPressCollectionDetail();
  }

  function handlePressOverseasTransferDetail() {
    onPressOverseasTransferDetail();
  }

  return (
    <View className="bg-light-gray rounded-10 min-h-[183px] justify-center gap-[22px] px-16 py-12">
      <View className="gap-4">
        <View className="flex-row items-center justify-between gap-10">
          <Text
            accessibilityRole="header"
            className="text-headline-1 text-strong shrink font-semibold"
          >
            {title}
          </Text>
          <Text className="text-caption-1 text-strong font-medium">
            {provider}
          </Text>
        </View>
        <Text className="text-body-2 text-secondary font-medium">
          {description}
        </Text>
      </View>
      <View className="gap-18">
        <SignupAgreementRow
          label="개인정보 수집·이용 동의"
          accessibilityContext={title}
          isRequired={false}
          isChecked={consent.isCollectionAgreed}
          onToggle={handleToggleCollection}
          onPressDetail={handlePressCollectionDetail}
        />
        <SignupAgreementRow
          label="개인정보 국외 이전 동의"
          accessibilityContext={title}
          isRequired={false}
          isChecked={consent.isOverseasTransferAgreed}
          onToggle={handleToggleOverseasTransfer}
          onPressDetail={handlePressOverseasTransferDetail}
        />
      </View>
    </View>
  );
}
