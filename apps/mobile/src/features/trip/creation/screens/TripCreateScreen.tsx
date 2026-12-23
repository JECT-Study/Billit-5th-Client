import * as Crypto from 'expo-crypto';
import {
  type NativeStackNavigationProp,
  router,
  useFocusEffect,
  useNavigation,
} from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TripCountrySelect } from '@/features/trip/shared/components/TripCountrySelect';
import { TripCurrencyField } from '@/features/trip/shared/components/TripCurrencyField';
import { TripDateRangeField } from '@/features/trip/shared/components/TripDateRangeField';
import { TripMemberCapacityField } from '@/features/trip/shared/components/TripMemberCapacityField';
import { useCreateTripMutation } from '@/features/trip/creation/hooks/useCreateTripMutation';
import { useDelayedTripTextFieldError } from '@/features/trip/creation/hooks/useDelayedTripTextFieldError';
import {
  INITIAL_TRIP_DRAFT,
  TRIP_COUNTRIES,
  type TripCountryCode,
  type TripCreationDraft,
  type TripCreationStep,
  type TripCurrency,
} from '@/features/trip/shared/tripCreationForm';
import {
  getTripCreationAttempt,
  toCreateTripRequest,
  type TripCreationAttempt,
} from '@/features/trip/creation/services/tripCreationRequest';
import {
  isTripStepInputEmpty,
  tripCreationSchema,
  validateTripCreationStep,
} from '@/features/trip/shared/tripCreationSchema';
import { parseApiError } from '@/lib/apiError';
import { Button } from '@/shared/ui/Button';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { StepIndicator } from '@/shared/ui/StepIndicator';
import { Text } from '@/shared/ui/Text';
import { TextField } from '@/shared/ui/TextField';
import { Toast } from '@/shared/ui/Toast';

const LAST_STEP = 6;
const NICKNAME_STEP = 5;
const REQUIRED_INPUT_MESSAGE = '필수 입력란을 채워주세요!';

export function TripCreateScreen() {
  const [draft, setDraft] = useState<TripCreationDraft>(INITIAL_TRIP_DRAFT);
  const [step, setStep] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isRequiredErrorShown, setIsRequiredErrorShown] = useState(false);
  const [isInitialFocusReady, setIsInitialFocusReady] = useState(
    Platform.OS !== 'ios',
  );
  const rootNavigation =
    useNavigation<NativeStackNavigationProp<ReactNavigation.RootParamList>>(
      '/',
    );
  const createTripMutation = useCreateTripMutation();
  const attemptRef = useRef<TripCreationAttempt | null>(null);
  const isSubmittingRef = useRef(false);
  const tripNameInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;

    const unsubscribe = rootNavigation.addListener('transitionEnd', (event) => {
      if (!event.data.closing) setIsInitialFocusReady(true);
    });
    // 직접 진입 등 전환 이벤트가 없는 경우에도 입력을 시작할 수 있게 한다.
    const fallback = setTimeout(() => setIsInitialFocusReady(true), 700);
    return () => {
      unsubscribe();
      clearTimeout(fallback);
    };
  }, [rootNavigation]);

  useEffect(() => {
    if (Platform.OS === 'ios' && isInitialFocusReady && step === 0) {
      tripNameInputRef.current?.focus();
    }
  }, [isInitialFocusReady, step]);

  const nameError = useDelayedTripTextFieldError('name', draft.name);
  const nicknameError = useDelayedTripTextFieldError(
    'nickname',
    draft.nickname,
  );
  const isLastStep = step === LAST_STEP;
  const isStepValid = isLastStep
    ? tripCreationSchema.safeParse(draft).success
    : validateTripCreationStep(draft, step as TripCreationStep) === null;

  function updateDraft(patch: Partial<TripCreationDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  const handlePressBack = useCallback(() => {
    if (isSubmittingRef.current || createTripMutation.isPending) return;
    if (step === 0) {
      router.back();
      return;
    }
    setIsRequiredErrorShown(false);
    Keyboard.dismiss();
    setStep((current) => current - 1);
  }, [step, createTripMutation.isPending]);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handlePressBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [handlePressBack]),
  );

  async function handlePressNext() {
    if (isSubmittingRef.current) return;
    if (!isStepValid) {
      nameError.validateNow();
      nicknameError.validateNow();
      // 비어 있으면 공통 토스트로 알리고, 형식이 틀린 경우는 입력창 아래 문구가 이미 보인다
      if (isLastStep || isTripStepInputEmpty(draft, step as TripCreationStep)) {
        setIsRequiredErrorShown(true);
        setToastMessage(REQUIRED_INPUT_MESSAGE);
      }
      return;
    }
    if (isLastStep) {
      const result = tripCreationSchema.safeParse(draft);
      if (!result.success) return;

      const request = toCreateTripRequest(result.data);
      const attempt = getTripCreationAttempt(
        request,
        attemptRef.current,
        Crypto.randomUUID,
      );
      attemptRef.current = attempt;
      isSubmittingRef.current = true;
      Keyboard.dismiss();

      try {
        const trip = await createTripMutation.mutateAsync({
          request,
          idempotencyKey: attempt.idempotencyKey,
        });
        router.replace({
          pathname: '/trips/created',
          params: { tripId: trip.tripId, name: trip.name },
        });
      } catch (error) {
        const apiError = parseApiError(error);
        if (apiError?.code === 'TRIP_IDEMPOTENCY_KEY_REUSED') {
          attemptRef.current = null;
        }
        setToastMessage(
          apiError?.message ?? '여행방을 만들지 못했어요. 다시 시도해주세요.',
        );
        isSubmittingRef.current = false;
      }
      return;
    }
    Keyboard.dismiss();
    setIsRequiredErrorShown(false);
    setStep((current) => current + 1);
  }

  function handleDismissToast() {
    setToastMessage(null);
  }

  function handleChangeName(name: string) {
    setIsRequiredErrorShown(false);
    nameError.clearError();
    updateDraft({ name });
  }

  function handleChangeNickname(nickname: string) {
    setIsRequiredErrorShown(false);
    nicknameError.clearError();
    updateDraft({ nickname });
  }

  function handleBlurName() {
    nameError.validateNow();
  }

  function handleBlurNickname() {
    nicknameError.validateNow();
  }

  function handleSelectCountry(code: TripCountryCode) {
    if (code === draft.countryCode) return;
    const country = TRIP_COUNTRIES.find((item) => item.code === code);
    updateDraft({
      countryCode: code,
      baseCurrency: country?.currency ?? draft.baseCurrency,
    });
  }

  function handleChangeCustomCountryName(customCountryName: string) {
    updateDraft({ customCountryName });
  }

  function handleChangeCurrency(baseCurrency: TripCurrency) {
    updateDraft({ baseCurrency });
  }

  function handleSelectDate(target: 'startDate' | 'endDate', date: string) {
    if (target === 'startDate') {
      // 시작일이 종료일보다 늦어지면 종료일을 다시 고르게 비운다.
      updateDraft({
        startDate: date,
        endDate: draft.endDate && draft.endDate < date ? '' : draft.endDate,
      });
    } else {
      updateDraft({ endDate: date });
    }
  }

  function handleSelectMemberCount(value: number) {
    updateDraft({ memberCapacity: value });
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <NavigationHeader
          title="여행방 만들기"
          onPressBack={handlePressBack}
          isBackDisabled={createTripMutation.isPending}
        />
        <View className="px-24">
          <StepIndicator
            stepCount={6}
            currentStepIndex={Math.min(step, NICKNAME_STEP)}
            className="mt-12"
          />
        </View>

        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-32 px-24 pb-32 pt-24"
          keyboardShouldPersistTaps="handled"
          pointerEvents={createTripMutation.isPending ? 'none' : 'auto'}
          accessibilityElementsHidden={createTripMutation.isPending}
          importantForAccessibility={
            createTripMutation.isPending ? 'no-hide-descendants' : 'auto'
          }
        >
          {step === NICKNAME_STEP ? (
            <>
              <Text className="text-heading-1 font-semibold text-black">
                닉네임을 입력해주세요.
              </Text>
              <TextField
                label="닉네임"
                showLabel={false}
                value={draft.nickname}
                placeholder="닉네임을 입력해주세요"
                maxLength={10}
                onChangeText={handleChangeNickname}
                onBlur={handleBlurNickname}
                hint="한글, 영문, 숫자 1~10자"
                errorMessage={nicknameError.errorMessage}
                hasError={isRequiredErrorShown}
                autoFocus
              />
            </>
          ) : null}

          {step === 0 ? (
            <Text className="text-heading-1 font-semibold text-black">
              {'먼저 여행에 필요한 정보를\n여쭤볼게요!'}
            </Text>
          ) : null}

          {step === 4 ? (
            <>
              <Text className="text-heading-1 font-semibold text-black">
                {'본인을 포함해, 총 몇 명이\n여행하나요?'}
              </Text>
              <TripMemberCapacityField
                value={draft.memberCapacity}
                onChange={handleSelectMemberCount}
                showLabel={false}
              />
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Text className="text-heading-1 font-semibold text-black">
                여행 기간을 선택해주세요.
              </Text>
              <TripDateRangeField
                startDate={draft.startDate}
                endDate={draft.endDate}
                onSelectDate={handleSelectDate}
                showLabel={false}
              />
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Text className="text-heading-1 font-semibold text-black">
                기본 통화를 선택해주세요.
              </Text>
              <TripCurrencyField
                value={draft.baseCurrency}
                onChange={handleChangeCurrency}
                variant="compact"
              />
            </>
          ) : null}

          {step === 1 ? (
            <>
              <Text className="text-heading-1 font-semibold text-black">
                어디로 떠나시나요?
              </Text>
              <TripCountrySelect
                countryCode={draft.countryCode}
                customCountryName={draft.customCountryName}
                onSelectCountry={handleSelectCountry}
                onChangeCustomCountryName={handleChangeCustomCountryName}
                showLabel={false}
              />
            </>
          ) : null}

          {step === 0 ? (
            <TextField
              label="여행명"
              showLabel={false}
              value={draft.name}
              placeholder="여행명을 입력해주세요"
              maxLength={15}
              onChangeText={handleChangeName}
              onBlur={handleBlurName}
              hint={step === 0 ? '한글, 영문, 숫자 1~15자' : undefined}
              errorMessage={nameError.errorMessage}
              hasError={step === 0 && isRequiredErrorShown}
              autoFocus={Platform.OS !== 'ios'}
              inputRef={tripNameInputRef}
            />
          ) : null}
          {isLastStep ? (
            <>
              <Text className="text-heading-1 font-semibold text-black">
                여행방 미리보기
              </Text>
              <TextField
                label="여행명"
                value={draft.name}
                placeholder="여행명을 입력해주세요"
                maxLength={15}
                onChangeText={handleChangeName}
                onBlur={handleBlurName}
                errorMessage={nameError.errorMessage}
              />
              <TripCountrySelect
                countryCode={draft.countryCode}
                customCountryName={draft.customCountryName}
                onSelectCountry={handleSelectCountry}
                onChangeCustomCountryName={handleChangeCustomCountryName}
                isCustomInputAutoFocused={false}
              />
              <View className="gap-10">
                <Text className="text-secondary text-label-1 font-medium">
                  기본 통화
                </Text>
                <TripCurrencyField
                  value={draft.baseCurrency}
                  onChange={handleChangeCurrency}
                  variant="compact"
                />
              </View>
              <TripDateRangeField
                startDate={draft.startDate}
                endDate={draft.endDate}
                onSelectDate={handleSelectDate}
              />
              <TripMemberCapacityField
                label="본인 포함 참여자"
                value={draft.memberCapacity}
                onChange={handleSelectMemberCount}
                menuPlacement="above"
              />
              <TextField
                label="닉네임"
                value={draft.nickname}
                placeholder="닉네임을 입력해주세요"
                maxLength={10}
                onChangeText={handleChangeNickname}
                onBlur={handleBlurNickname}
                errorMessage={nicknameError.errorMessage}
              />
            </>
          ) : null}
        </ScrollView>

        <View className="px-24 pb-8 pt-8">
          {step === NICKNAME_STEP ? (
            <Text className="text-secondary text-caption-1 mb-12 text-center font-medium">
              {
                '앞으로 이 여행방에서 사용할 닉네임이에요.\n실명이나 연락처는 입력하지 말아 주세요.'
              }
            </Text>
          ) : null}
          {/* 비어 있어도 눌러서 필수 입력 안내를 띄우므로 disabled 대신 같은 모습의 secondary로 보여준다. */}
          <View className="flex-row gap-10">
            {step > 0 ? (
              <Button
                label="이전"
                variant="blue"
                onPress={handlePressBack}
                isDisabled={createTripMutation.isPending}
                className="w-[82px]"
              />
            ) : null}
            <Button
              label={
                createTripMutation.isPending
                  ? '여행방 생성 중...'
                  : isLastStep
                    ? '여행방 만들기'
                    : '다음'
              }
              variant={isStepValid ? 'primary' : 'secondary'}
              onPress={handlePressNext}
              isLoading={createTripMutation.isPending}
              className="flex-1"
            />
          </View>
        </View>
      </KeyboardAvoidingView>

      {toastMessage ? (
        <Toast message={toastMessage} onDismiss={handleDismissToast} />
      ) : null}
    </SafeAreaView>
  );
}
