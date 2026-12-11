import { Pressable, View } from 'react-native';

import { SignupAgreementRow } from '@/features/auth/components/SignupAgreementRow';
import type { RegistrationTerms } from '@/features/auth/registrationInfoSchema';
import { Checkbox } from '@/shared/ui/Checkbox';
import { Text } from '@/shared/ui/Text';

type SignupAgreementListProps = {
  terms: readonly RegistrationTerms[];
  isAgeEligible: boolean;
  agreements: Record<string, boolean>;
  isAllChecked: boolean;
  onToggleAll: () => void;
  onToggleAgeEligible: () => void;
  onToggleTerms: (termsId: string) => void;
  onPressTermsDetail: (terms: RegistrationTerms) => void;
};

export function SignupAgreementList({
  terms,
  isAgeEligible,
  agreements,
  isAllChecked,
  onToggleAll,
  onToggleAgeEligible,
  onToggleTerms,
  onPressTermsDetail,
}: SignupAgreementListProps) {
  function handlePressToggleAll() {
    onToggleAll();
  }

  function handleToggleAgeEligible() {
    onToggleAgeEligible();
  }

  return (
    <View className="gap-32">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="전체 선택"
        accessibilityState={{ checked: isAllChecked }}
        hitSlop={{ top: 9, bottom: 9 }}
        onPress={handlePressToggleAll}
        className="h-24 flex-row items-center gap-10 self-start"
      >
        <Checkbox isChecked={isAllChecked} />
        <Text className="text-label-1 text-gray-7 font-medium">전체 선택</Text>
      </Pressable>
      <View className="gap-18">
        {terms
          .filter((item) => item.isRequired)
          .map((item) => (
            <SignupAgreementRow
              key={item.termsId}
              label={item.title}
              isRequired={item.isRequired}
              isChecked={agreements[item.termsId] === true}
              onToggle={() => onToggleTerms(item.termsId)}
              onPressDetail={() => onPressTermsDetail(item)}
            />
          ))}
        <SignupAgreementRow
          label="만 18세 이상입니다."
          isRequired
          isChecked={isAgeEligible}
          onToggle={handleToggleAgeEligible}
        />
        {terms
          .filter((item) => !item.isRequired)
          .map((item) => (
            <SignupAgreementRow
              key={item.termsId}
              label={item.title}
              isRequired={item.isRequired}
              isChecked={agreements[item.termsId] === true}
              onToggle={() => onToggleTerms(item.termsId)}
              onPressDetail={() => onPressTermsDetail(item)}
            />
          ))}
      </View>
    </View>
  );
}
