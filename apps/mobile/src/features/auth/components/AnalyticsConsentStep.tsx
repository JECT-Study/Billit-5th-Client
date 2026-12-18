import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import {
  ANALYTICS_SERVICES,
  getAnalyticsTitle,
} from '@/features/auth/analyticsServices';
import { AnalyticsConsentCard } from '@/features/auth/components/AnalyticsConsentCard';
import {
  getAnalyticsConsent,
  type AnalyticsConsent,
  type AnalyticsConsents,
} from '@/features/auth/signupDraft';
import type { AnalyticsTerms } from '@/features/auth/signupTerms';
import { Button } from '@/shared/ui/Button';
import { GradientText } from '@/shared/ui/GradientText';
import { Text } from '@/shared/ui/Text';
import { COLORS, TEXT_COLORS } from '@/theme/theme.generated';

type AnalyticsConsentStepProps = {
  terms: readonly AnalyticsTerms[];
  savedConsents: AnalyticsConsents;
  onSave: (consents: AnalyticsConsents) => void;
  onPressTermsDetail: (contentUrl: string) => void;
};

export function AnalyticsConsentStep({
  terms,
  savedConsents,
  onSave,
  onPressTermsDetail,
}: AnalyticsConsentStepProps) {
  const [consents, setConsents] = useState(savedConsents);

  function toggleConsent(termsId: string, field: keyof AnalyticsConsent) {
    setConsents((current) => {
      const consent = getAnalyticsConsent(current, termsId);
      return {
        ...current,
        [termsId]: { ...consent, [field]: !consent[field] },
      };
    });
  }

  function openDocument(contentUrl: string, document: string) {
    onPressTermsDetail(`${contentUrl.trim().replace(/\/+$/, '')}/${document}`);
  }

  function handlePressSave() {
    onSave(consents);
  }

  return (
    <>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-24 pb-24 pt-40"
      >
        <View className="gap-24">
          <View className="gap-12">
            <GradientText
              text={`${getAnalyticsTitle(terms)} (선택)`}
              size="title-3"
              family="suit-medium"
              className="text-title-3 font-medium"
              startColor={TEXT_COLORS.primary}
              endColor={COLORS['teal-gradient-end']}
              accessibilityRole="header"
            />
            <Text className="text-body-2 text-secondary font-medium">
              {
                '각 서비스는 두 항목에 모두 동의해야 켜져요.\n동의하지 않아도 앱을 이용할 수 있어요.'
              }
            </Text>
          </View>
          <View className="gap-10">
            {terms.map(({ termsId, kind, contentUrl }) => (
              <AnalyticsConsentCard
                key={termsId}
                {...ANALYTICS_SERVICES[kind]}
                consent={getAnalyticsConsent(consents, termsId)}
                onToggleConsent={(field) => toggleConsent(termsId, field)}
                onPressCollectionDetail={() =>
                  openDocument(contentUrl, 'collection')
                }
                onPressOverseasTransferDetail={() =>
                  openDocument(contentUrl, 'overseas-transfer')
                }
              />
            ))}
          </View>
        </View>
      </ScrollView>
      <View className="px-24 pb-[19px]">
        <Button label="저장하기" variant="primary" onPress={handlePressSave} />
      </View>
    </>
  );
}
