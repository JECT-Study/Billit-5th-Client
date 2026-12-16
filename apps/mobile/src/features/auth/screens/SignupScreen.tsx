import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { parseApiError } from '@/lib/apiError';
import { getPrivacyPolicyUrl } from '@/lib/webUrl';
import { Button } from '@/shared/ui/Button';
import { GradientText } from '@/shared/ui/GradientText';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { CaretRightMdIcon } from '@/shared/ui/icons';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS, TEXT_COLORS } from '@/theme/theme.generated';

import { AnalyticsConsentStep } from '@/features/auth/components/AnalyticsConsentStep';
import { SignupAgreementList } from '@/features/auth/components/SignupAgreementList';
import { useCompleteRegistrationMutation } from '@/features/auth/hooks/useCompleteRegistrationMutation';
import { useRegistrationQuery } from '@/features/auth/hooks/useRegistrationQuery';
import { RegistrationTokenExpiredError } from '@/features/auth/registrationTokenExpiredError';
import { getRegistrationToken } from '@/features/auth/services/authStorage';
import { clearRegistrationSession } from '@/features/auth/services/clearRegistrationSession';
import {
  isTermsContentUrl,
  openTermsContent,
} from '@/features/auth/services/openTermsContent';
import {
  initialSignupDraft,
  isRequiredAgreed,
  resetAgreements,
  toggleAll,
  toggleAnalytics,
  toSignupFormValues,
  type AnalyticsConsents,
  type SignupDraft,
} from '@/features/auth/signupDraft';
import {
  createSignupFormSchema,
  toCompleteRegistrationRequest,
} from '@/features/auth/signupForm';
import { groupSignupTerms } from '@/features/auth/signupTerms';

export function SignupScreen() {
  const registrationQuery = useRegistrationQuery();
  const completeRegistrationMutation = useCompleteRegistrationMutation();
  const isRegistrationPending = completeRegistrationMutation.isPending;
  const [form, setForm] = useState<SignupDraft>(initialSignupDraft);
  const [isRegistrationTokenValid, setIsRegistrationTokenValid] = useState<
    boolean | null
  >(null);
  const [isAnalyticsStepOpen, setIsAnalyticsStepOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);
  const terms = registrationQuery.data?.terms;
  const analyticsTerms = groupSignupTerms(terms ?? []).analytics;
  const isAnalyticsStepVisible =
    isAnalyticsStepOpen && analyticsTerms.length > 0;
  const isRequiredAgreementComplete =
    terms !== undefined && isRequiredAgreed(form, terms);

  const handlePressBack = useCallback(() => {
    if (isAnalyticsStepVisible) {
      setIsAnalyticsStepOpen(false);
      return;
    }
    // 요청이 끝난 뒤 성공 이동이 로그인 화면 위에서 /onboarding으로 이어지지 않게 막는다.
    if (isRegistrationPending || isSubmittingRef.current) {
      return;
    }
    clearRegistrationSession();
    router.replace('/login');
  }, [isAnalyticsStepVisible, isRegistrationPending]);

  useEffect(() => {
    let isCurrent = true;
    getRegistrationToken()
      .then((token) => {
        if (!token) {
          clearRegistrationSession();
          if (isCurrent) {
            setIsRegistrationTokenValid(false);
            router.replace('/login');
          }
          return;
        }
        if (isCurrent) {
          setIsRegistrationTokenValid(true);
        }
      })
      .catch(() => {
        if (isCurrent) {
          clearRegistrationSession();
          setIsRegistrationTokenValid(false);
          router.replace('/login');
        }
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        handlePressBack();
        return true;
      },
    );
    return () => subscription.remove();
  }, [handlePressBack]);

  function showToast(message: string) {
    setToastMessage(message);
  }

  function handleDismissToast() {
    setToastMessage(null);
  }

  function handleRetryRegistration() {
    void registrationQuery.refetch();
  }

  function handleToggleAll() {
    setForm((current) => toggleAll(current, terms ?? []));
  }

  function handleToggleAnalytics() {
    setForm((current) => toggleAnalytics(current, analyticsTerms));
  }

  function handlePressAnalyticsDetail() {
    setIsAnalyticsStepOpen(true);
  }

  function handleSaveAnalytics(analyticsConsents: AnalyticsConsents) {
    setForm((current) => ({ ...current, analyticsConsents }));
    setIsAnalyticsStepOpen(false);
  }

  function handleToggleAgeEligible() {
    setForm((current) => ({
      ...current,
      isAgeEligible: !current.isAgeEligible,
    }));
  }

  function handleToggleTerms(termsId: string) {
    setForm((current) => ({
      ...current,
      agreements: {
        ...current.agreements,
        [termsId]: current.agreements[termsId] !== true,
      },
    }));
  }

  async function openContent(url: string | null, notReadyMessage: string) {
    if (!url || !isTermsContentUrl(url)) {
      showToast(notReadyMessage);
      return;
    }
    try {
      await openTermsContent(url);
    } catch {
      showToast('약관을 열지 못했어요. 잠시 후 다시 시도해주세요.');
    }
  }

  function handlePressTermsDetail(contentUrl: string) {
    void openContent(contentUrl, '약관 내용을 준비하고 있어요.');
  }

  function handlePressPrivacyPolicy() {
    void openContent(getPrivacyPolicyUrl(), '안내 내용을 준비하고 있어요.');
  }

  function showExpiredAndLeave() {
    clearRegistrationSession();
    Alert.alert('가입 시간이 만료됐어요', undefined, [
      {
        text: '확인',
        onPress: () => {
          router.replace('/login');
        },
      },
    ]);
  }

  async function handlePressCompleteSignup() {
    if (isSubmittingRef.current) {
      return;
    }
    isSubmittingRef.current = true;
    try {
      const token = await getRegistrationToken();
      if (!token) {
        showExpiredAndLeave();
        return;
      }

      if (!terms) {
        if (parseApiError(registrationQuery.error)?.status === 401) {
          showExpiredAndLeave();
          return;
        }
        if (!registrationQuery.isError) {
          return;
        }
        showToast('약관을 불러오지 못했어요. 다시 시도해주세요.');
        const refreshed = await registrationQuery.refetch();
        if (parseApiError(refreshed.error)?.status === 401) {
          showExpiredAndLeave();
        }
        return;
      }

      const requiredTermsIds = terms
        .filter((term) => term.isRequired)
        .map((term) => term.termsId);
      const parsed = createSignupFormSchema(requiredTermsIds).safeParse(
        toSignupFormValues(form, terms),
      );
      if (!parsed.success) {
        const field = parsed.error.issues[0]?.path[0];
        if (field === 'agreements') {
          showToast('필수 약관에 동의해주세요.');
          return;
        }
        if (field === 'isAgeEligible') {
          showToast('만 18세 이상인지 확인해주세요.');
          return;
        }
        showToast(parsed.error.issues[0]?.message ?? '입력값을 확인해주세요.');
        return;
      }

      const request = toCompleteRegistrationRequest(parsed.data, terms);
      await completeRegistrationMutation.mutateAsync(request);
      router.replace('/onboarding');
    } catch (error) {
      if (error instanceof RegistrationTokenExpiredError) {
        showExpiredAndLeave();
        return;
      }

      const apiError = parseApiError(error);
      if (apiError?.status === 401) {
        showExpiredAndLeave();
        return;
      }
      if (
        apiError?.status === 400 &&
        apiError.code === 'USER_REQUIRED_AGREEMENT_MISSING'
      ) {
        showToast(apiError.message ?? '필수 약관에 동의해주세요.');
        return;
      }
      if (
        apiError?.status === 400 &&
        apiError.code === 'COMMON_INVALID_REQUEST'
      ) {
        const refreshed = await registrationQuery.refetch();
        if (parseApiError(refreshed.error)?.status === 401) {
          showExpiredAndLeave();
          return;
        }
        if (refreshed.data) {
          setForm(resetAgreements);
        }
        showToast('약관이 개정됐을 수 있어요. 다시 확인해주세요.');
        return;
      }
      if (apiError?.status === null) {
        showToast(
          '가입을 완료하지 못했어요. 네트워크 연결을 확인한 뒤 다시 시도해주세요.',
        );
        return;
      }
      showToast(
        `가입을 완료하지 못했어요. ${
          apiError?.message ??
          (error instanceof Error
            ? error.message
            : '잠시 후 다시 시도해주세요.')
        }`,
      );
    } finally {
      isSubmittingRef.current = false;
    }
  }

  if (isRegistrationTokenValid !== true) {
    return null;
  }

  if (isAnalyticsStepVisible) {
    return (
      <SafeAreaView className="bg-surface-default flex-1">
        <NavigationHeader title="정보 입력" onPressBack={handlePressBack} />
        <AnalyticsConsentStep
          terms={analyticsTerms}
          savedConsents={form.analyticsConsents}
          onSave={handleSaveAnalytics}
          onPressTermsDetail={handlePressTermsDetail}
        />
        {toastMessage ? (
          <Toast message={toastMessage} onDismiss={handleDismissToast} />
        ) : null}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="bg-surface-default flex-1">
      <NavigationHeader
        title="정보 입력"
        onPressBack={handlePressBack}
        isBackDisabled={isRegistrationPending}
      />
      <ScrollView className="flex-1" contentContainerClassName="pb-24 pt-40">
        <View className="gap-40 px-24">
          <GradientText
            text="꼭 필요한 동의를 추렸어요."
            size="title-3"
            family="suit-medium"
            className="text-title-3 font-medium"
            startColor={TEXT_COLORS.primary}
            endColor={COLORS['teal-gradient-end']}
            accessibilityRole="header"
          />
          {registrationQuery.data ? (
            <SignupAgreementList
              terms={registrationQuery.data.terms}
              draft={form}
              onToggleAll={handleToggleAll}
              onToggleAgeEligible={handleToggleAgeEligible}
              onToggleTerms={handleToggleTerms}
              onToggleAnalytics={handleToggleAnalytics}
              onPressAnalyticsDetail={handlePressAnalyticsDetail}
              onPressTermsDetail={handlePressTermsDetail}
            />
          ) : registrationQuery.isError ? (
            <View className="gap-12">
              <Text className="text-label-1 text-secondary">
                약관을 불러오지 못했어요.
              </Text>
              <Button
                label="다시 시도"
                variant="light"
                size="compact"
                onPress={handleRetryRegistration}
              />
            </View>
          ) : (
            <View
              accessibilityLabel="약관을 불러오는 중"
              accessibilityRole="progressbar"
              className="gap-32"
            >
              <Skeleton className="rounded-4 h-24 w-[110px]" />
              <View className="gap-18">
                {[0, 1, 2, 3].map((key) => (
                  <View key={key} className="h-24 flex-row items-center gap-10">
                    <Skeleton className="rounded-4 h-24 w-24" />
                    <Skeleton className="rounded-4 h-[16px] w-[160px]" />
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
        <View className="bg-gray-1 mt-24 h-6" />
        <View className="px-24 pt-24">
          <Pressable
            accessibilityRole="button"
            onPress={handlePressPrivacyPolicy}
            className="flex-row items-center justify-between gap-10"
          >
            <Text className="text-label-1 text-secondary flex-1 font-medium">
              {
                '서비스 제공에 필요한 개인정보는\n개인정보 처리방침에 따라 처리돼요.'
              }
            </Text>
            <CaretRightMdIcon color={COLORS['icon-inactive']} />
          </Pressable>
        </View>
      </ScrollView>
      <View className="px-24 pb-[19px]">
        <Button
          label={
            isRequiredAgreementComplete
              ? '동의하고 회원가입 완료하기'
              : '회원가입 완료하기'
          }
          onPress={handlePressCompleteSignup}
          variant={isRequiredAgreementComplete ? 'primary' : 'secondary'}
          isDisabled={isRegistrationPending}
        />
      </View>
      {toastMessage ? (
        <Toast message={toastMessage} onDismiss={handleDismissToast} />
      ) : null}
    </SafeAreaView>
  );
}
