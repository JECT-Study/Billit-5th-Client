import { View } from 'react-native';

import { SignupAgreementRow } from '@/features/auth/components/SignupAgreementRow';
import type { AnalyticsConsent } from '@/features/auth/signupDraft';

export type AnalyticsDocument = 'collection' | 'overseas-transfer';

type AnalyticsAgreementGroupProps = {
  title: string;
  provider: string;
  consent: AnalyticsConsent;
  onToggleService: () => void;
  onToggleConsent: (field: keyof AnalyticsConsent) => void;
  onPressDetail: (document: AnalyticsDocument) => void;
};

// 상위와 하위 줄 사이 10px, 하위 줄 사이 6px라 터치 영역이 겹치지 않게 위아래를 줄인다.
const SERVICE_HIT_SLOP = 7;
const CONSENT_HIT_SLOP = 3;

export function AnalyticsAgreementGroup({
  title,
  provider,
  consent,
  onToggleService,
  onToggleConsent,
  onPressDetail,
}: AnalyticsAgreementGroupProps) {
  const isServiceAgreed =
    consent.isCollectionAgreed && consent.isOverseasTransferAgreed;

  function handleToggleService() {
    onToggleService();
  }

  function handleToggleCollection() {
    onToggleConsent('isCollectionAgreed');
  }

  function handleToggleOverseasTransfer() {
    onToggleConsent('isOverseasTransferAgreed');
  }

  function handlePressCollectionDetail() {
    onPressDetail('collection');
  }

  function handlePressOverseasTransferDetail() {
    onPressDetail('overseas-transfer');
  }

  return (
    <View className="gap-10">
      <SignupAgreementRow
        label={`${title} 동의`}
        caption={provider}
        isEmphasized
        verticalHitSlop={SERVICE_HIT_SLOP}
        isRequired={false}
        isChecked={isServiceAgreed}
        onToggle={handleToggleService}
      />
      <View className="gap-6 pl-[34px]">
        <SignupAgreementRow
          label="개인정보 수집·이용 동의"
          accessibilityContext={title}
          verticalHitSlop={CONSENT_HIT_SLOP}
          isRequired={false}
          isChecked={consent.isCollectionAgreed}
          onToggle={handleToggleCollection}
          onPressDetail={handlePressCollectionDetail}
        />
        <SignupAgreementRow
          label="개인정보 국외 이전 동의"
          accessibilityContext={title}
          verticalHitSlop={CONSENT_HIT_SLOP}
          isRequired={false}
          isChecked={consent.isOverseasTransferAgreed}
          onToggle={handleToggleOverseasTransfer}
          onPressDetail={handlePressOverseasTransferDetail}
        />
      </View>
    </View>
  );
}
