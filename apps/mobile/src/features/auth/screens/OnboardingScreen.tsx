import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/shared/ui/Button';
import { StepIndicator } from '@/shared/ui/StepIndicator';

import { OnboardingAnimation } from '@/features/auth/components/OnboardingAnimation';
import { OnboardingTitle } from '@/features/auth/components/OnboardingTitle';
import { TRIPS_AFTER_SIGNUP_HREF } from '@/features/trip/invitation/hooks/useInviteCodeDialogOnSignup';
import { COLORS } from '@/theme/theme.generated';

const SCREEN_BACKGROUND = `linear-gradient(167deg, ${COLORS.white} 30%, ${COLORS['sky-10']} 100%)`;

const ONBOARDING_STEPS = [
  {
    title: '해외여행 정산을\n하나의 방에서 관리해요',
    animation: require('@/assets/lottie/home-swipe-scroll.json'),
  },
  {
    title: '여행에서 사용한 지출을\n동행자와 나눠요',
    animation: require('@/assets/lottie/expense-split.json'),
  },
  {
    title: '원하는 지출을 골라\n언제든 정산해요',
    animation: require('@/assets/lottie/settle-select.json'),
  },
  {
    title: '간편하게 정산 관계를\n확인해요',
    animation: require('@/assets/lottie/receipt-scroll.json'),
  },
] as const;

export function OnboardingScreen() {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const step = ONBOARDING_STEPS[currentStepIndex];
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === ONBOARDING_STEPS.length - 1;

  function handlePressPrevious() {
    setCurrentStepIndex((stepIndex) => Math.max(stepIndex - 1, 0));
  }

  function handlePressNext() {
    setCurrentStepIndex((stepIndex) =>
      Math.min(stepIndex + 1, ONBOARDING_STEPS.length - 1),
    );
  }

  function handlePressSkip() {
    router.replace(TRIPS_AFTER_SIGNUP_HREF);
  }

  function handlePressFinishSignup() {
    router.replace(TRIPS_AFTER_SIGNUP_HREF);
  }

  return (
    <SafeAreaView
      className="flex-1"
      style={{ experimental_backgroundImage: SCREEN_BACKGROUND }}
    >
      <StepIndicator
        stepCount={ONBOARDING_STEPS.length}
        currentStepIndex={currentStepIndex}
        className="mx-24 mt-[29px]"
      />
      <View className="pt-26 flex-1 px-24">
        <OnboardingTitle title={step.title} />
        <View className="mt-[64px] flex-1 items-center">
          <OnboardingAnimation
            key={currentStepIndex}
            source={step.animation}
            onComplete={handlePressNext}
          />
        </View>
        <View className="absolute inset-0 flex-row">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="이전 단계"
            disabled={isFirstStep}
            onPress={handlePressPrevious}
            className="flex-1"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="다음 단계"
            disabled={isLastStep}
            onPress={handlePressNext}
            className="flex-1"
          />
        </View>
      </View>
      <View className="px-24 pb-8 pt-[34px]">
        {isLastStep ? (
          <Button label="시작하기" onPress={handlePressFinishSignup} />
        ) : (
          <Button variant="blue" label="건너뛰기" onPress={handlePressSkip} />
        )}
      </View>
    </SafeAreaView>
  );
}
