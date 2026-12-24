import { Pressable, View } from 'react-native';

import { ANALYTICS_SERVICES } from '@/features/auth/analyticsServices';
import {
  AnalyticsAgreementGroup,
  type AnalyticsDocument,
} from '@/features/auth/components/AnalyticsAgreementGroup';
import { SignupAgreementRow } from '@/features/auth/components/SignupAgreementRow';
import type { RegistrationTerms } from '@/features/auth/registrationInfoSchema';
import {
  getAnalyticsConsent,
  isAllAgreed,
  type AnalyticsConsent,
  type SignupDraft,
} from '@/features/auth/signupDraft';
import { groupSignupTerms } from '@/features/auth/signupTerms';
import { Checkbox } from '@/shared/ui/Checkbox';
import { Text } from '@/shared/ui/Text';

type SignupAgreementListProps = {
  terms: readonly RegistrationTerms[];
  draft: SignupDraft;
  onToggleAll: () => void;
  onToggleAgeEligible: () => void;
  onToggleTerms: (termsId: string) => void;
  onToggleAnalyticsService: (termsId: string) => void;
  onToggleAnalyticsConsent: (
    termsId: string,
    field: keyof AnalyticsConsent,
  ) => void;
  onPressTermsDetail: (contentUrl: string) => void;
};

export function SignupAgreementList({
  terms,
  draft,
  onToggleAll,
  onToggleAgeEligible,
  onToggleTerms,
  onToggleAnalyticsService,
  onToggleAnalyticsConsent,
  onPressTermsDetail,
}: SignupAgreementListProps) {
  const { service, receipt, analytics, otherRequired, otherOptional } =
    groupSignupTerms(terms);
  const isAllChecked = isAllAgreed(draft, terms);

  function handleToggleAll() {
    onToggleAll();
  }

  function handleToggleAgeEligible() {
    onToggleAgeEligible();
  }

  function handlePressAnalyticsDetail(
    contentUrl: string,
    document: AnalyticsDocument,
  ) {
    onPressTermsDetail(`${contentUrl.trim().replace(/\/+$/, '')}/${document}`);
  }

  function renderTermsRow(item: RegistrationTerms, label = item.title) {
    return (
      <SignupAgreementRow
        key={item.termsId}
        label={label}
        isEmphasized
        isRequired={item.isRequired}
        isChecked={draft.agreements[item.termsId] === true}
        onToggle={() => onToggleTerms(item.termsId)}
        onPressDetail={() => onPressTermsDetail(item.contentUrl)}
      />
    );
  }

  return (
    <View className="gap-32">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="전체 선택"
        accessibilityState={{ checked: isAllChecked }}
        hitSlop={{ top: 9, bottom: 9 }}
        onPress={handleToggleAll}
        className="h-24 flex-row items-center gap-10 self-start"
      >
        <Checkbox isChecked={isAllChecked} />
        <Text className="text-label-1 text-strong font-semibold">
          전체 선택
        </Text>
      </Pressable>
      <View className="gap-18">
        {service && renderTermsRow(service, '서비스 이용약관 동의')}
        <SignupAgreementRow
          label="만 18세 이상입니다."
          isEmphasized
          isRequired
          isChecked={draft.isAgeEligible}
          onToggle={handleToggleAgeEligible}
        />
        {otherRequired.map((item) => renderTermsRow(item))}
        {analytics.map(({ termsId, kind, contentUrl }) => (
          <AnalyticsAgreementGroup
            key={termsId}
            title={ANALYTICS_SERVICES[kind].title}
            provider={ANALYTICS_SERVICES[kind].provider}
            consent={getAnalyticsConsent(draft.analyticsConsents, termsId)}
            onToggleService={() => onToggleAnalyticsService(termsId)}
            onToggleConsent={(field) =>
              onToggleAnalyticsConsent(termsId, field)
            }
            onPressDetail={(document) =>
              handlePressAnalyticsDetail(contentUrl, document)
            }
          />
        ))}
        {receipt && renderTermsRow(receipt, '영수증 자동 입력 국외 이전 동의')}
        {otherOptional.map((item) => renderTermsRow(item))}
      </View>
    </View>
  );
}
