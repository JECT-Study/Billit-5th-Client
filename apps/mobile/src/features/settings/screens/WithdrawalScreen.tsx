import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import WithdrawalRequiredIcon from '@/assets/icons/withdrawal-required.svg';
import { clearLocalSession } from '@/features/auth/services/clearLocalSession';
import { SessionExpiredError } from '@/features/auth/services/tokenRefresh';
import { useMyProfileQuery } from '@/features/settings/hooks/useMyProfileQuery';
import { finishWithdrawal } from '@/features/settings/services/finishWithdrawal';
import {
  getWithdrawalPreview,
  withdraw,
  type WithdrawalReason,
} from '@/features/settings/services/withdrawalApi';
import {
  getWithdrawalErrorMessage,
  getWithdrawalFailure,
} from '@/features/settings/withdrawalError';
import {
  createWithdrawalRequest,
  selectWithdrawalReason,
} from '@/features/settings/withdrawalForm';
import { useDisableBackGesture } from '@/shared/hooks/useDisableBackGesture';
import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { GradientText } from '@/shared/ui/GradientText';
import {
  CaretRightMdIcon,
  CloseSmIcon,
  InfoWarningIcon,
} from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { StepIndicator } from '@/shared/ui/StepIndicator';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

const OTHER_REASON_MAX_LENGTH = 100;

const REASONS: { value: WithdrawalReason; label: string }[] = [
  { value: 'SETTLEMENT_DONE', label: '정산을 모두 완료했어요' },
  { value: 'NO_CURRENCY', label: '지원 통화가 없어요' },
  { value: 'NO_FEATURE', label: '원하는 기능이 없어요' },
  { value: 'OTHER_SERVICE', label: '다른 서비스로 이동할 거예요' },
  { value: 'ETC', label: '기타 (선택)' },
];

export function WithdrawalScreen() {
  const [step, setStep] = useState(0);
  const [isAgreed, setAgreed] = useState(false);
  const [reasons, setReasons] = useState<WithdrawalReason[]>([]);
  const [otherText, setOtherText] = useState('');
  const [isConfirming, setConfirming] = useState(false);
  const [agreementNoticeKey, setAgreementNoticeKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const profile = useMyProfileQuery();
  const preview = useQuery({
    queryKey: ['withdrawal-preview'],
    queryFn: getWithdrawalPreview,
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: withdraw,
    retry: false,
    onSuccess: async () => {
      if (profile.data)
        await finishWithdrawal(profile.data.socialProvider).catch(() => {
          console.warn('탈퇴 후 로컬 세션을 완전히 정리하지 못했습니다.');
        });
    },
  });
  const count =
    preview.data?.incompleteTrips.reduce(
      (sum, trip) => sum + trip.incompleteTransferCount,
      0,
    ) ?? 0;

  // 탈퇴 요청 중에는 iOS 스와이프 뒤로가기로 화면을 벗어나지 않게 한다.
  useDisableBackGesture(mutation.isPending);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (mutation.isPending || isConfirming) return true;
          if (step === 1) {
            setStep(0);
            return true;
          }
          return false;
        },
      );
      return () => subscription.remove();
    }, [isConfirming, mutation.isPending, step]),
  );

  function handleClose() {
    if (!mutation.isPending) router.back();
  }
  function handlePressSettlements() {
    router.navigate('/settlements');
  }
  function handlePressNext() {
    if (step === 1) {
      setConfirming(true);
      return;
    }
    if (!isAgreed) {
      setAgreementNoticeKey((key) => key + 1);
      return;
    }
    setAgreementNoticeKey(0);
    setStep(1);
  }
  function toggle(reason: WithdrawalReason) {
    setReasons((current) =>
      current.includes(reason)
        ? current.filter((item) => item !== reason)
        : [...current, reason],
    );
  }
  function handleSubmit() {
    if (!profile.data || mutation.isPending) return;
    setError(null);
    mutation.mutate(createWithdrawalRequest(reasons, otherText), {
      onError: (requestError) => {
        setConfirming(false);
        const failure = getWithdrawalFailure(requestError);
        setError(getWithdrawalErrorMessage(failure));
        // 갱신 후 재요청까지 401이면 기존 인터셉터가 더 이상 세션을 종료하지 않는다.
        if (
          failure === 'unauthorized' &&
          !(requestError instanceof SessionExpiredError)
        ) {
          void clearLocalSession().catch(() => undefined);
        }
      },
    });
  }

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader
        title="회원탈퇴"
        onPressBack={() => (step === 1 ? setStep(0) : handleClose())}
        isBackDisabled={mutation.isPending}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="닫기"
            onPress={handleClose}
            disabled={mutation.isPending}
          >
            <CloseSmIcon />
          </Pressable>
        }
      />
      <StepIndicator
        stepCount={2}
        currentStepIndex={step}
        className="mx-24 mt-16"
      />
      {preview.isPending || profile.isPending ? (
        <ActivityIndicator className="mt-40" />
      ) : preview.isError || profile.isError ? (
        <View className="flex-1 justify-center gap-16 px-24">
          <Text className="text-primary text-body-2 text-center">
            정보를 불러오지 못했어요.
          </Text>
          <Button
            label="다시 시도"
            onPress={() => {
              void preview.refetch();
              void profile.refetch();
            }}
          />
        </View>
      ) : (
        <>
          <ScrollView
            className="flex-1"
            contentContainerClassName="grow px-24 pt-16 pb-24"
          >
            {step === 0 ? (
              <>
                <GradientText
                  text={
                    count > 0
                      ? '아직 남은 정산이 있어요.'
                      : 'Billit에서 탈퇴할까요?'
                  }
                  size="heading-1"
                  family="suit-semibold"
                  className="text-heading-1 font-semibold"
                  startColor={COLORS['gray-8']}
                  endColor="#43A0BF"
                  accessibilityRole="header"
                />
                <Text className="text-caption-1 text-sky-80 mt-10 font-medium">
                  {count > 0
                    ? '조금만 더 함께 해주시면 더 편리하게 여행 정산을 끝낼 수 있어요!'
                    : '조금만 더 함께 해주시면 더 편리하게 여행 정산을 할 수 있어요!'}
                </Text>
                {count > 0 ? (
                  <View className="mt-36 gap-8">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`미완료 송금 관계 ${count}건, 내 정산내역 보기`}
                      onPress={handlePressSettlements}
                      className="flex-row items-center justify-between"
                    >
                      <View className="flex-row items-center gap-6">
                        <InfoWarningIcon color={COLORS['red-alert-dark']} />
                        <Text className="text-label-1 text-red-alert-dark font-semibold">
                          미완료 송금 관계가 {count}건 있어요
                        </Text>
                      </View>
                      <CaretRightMdIcon color={COLORS['red-alert-dark']} />
                    </Pressable>
                    <View className="gap-2">
                      {preview.data?.incompleteTrips.map((trip) => (
                        <View
                          key={trip.tripId}
                          className="flex-row items-center justify-between gap-12 py-12"
                        >
                          <Text className="text-label-1 flex-1 font-medium text-sky-100">
                            {trip.tripName}
                          </Text>
                          <Text className="text-label-1 font-medium text-black">
                            {trip.incompleteTransferCount}건
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}
                {count > 0 ? <View className="min-h-[58px] flex-1" /> : null}
                <View
                  className={`bg-gray-1 rounded-16 gap-14 p-16 ${count > 0 ? '' : 'mt-32'}`}
                >
                  <Text className="text-label-1 text-secondary font-semibold">
                    탈퇴 후 이렇게 처리돼요
                  </Text>
                  <View className="gap-4">
                    <Text className="text-caption-1 text-strong font-semibold">
                      삭제되는 정보
                    </Text>
                    <Text className="text-caption-2 text-secondary">
                      계정 정보, 프로필, 내 정산서 등 개인 정보는 즉시 삭제돼요.
                    </Text>
                  </View>
                  <View className="gap-4">
                    <Text className="text-caption-1 text-strong font-semibold">
                      일시 보존되는 정보
                    </Text>
                    <Text className="text-caption-2 text-secondary">
                      진행 중인 정산에 필요한 송금 관계와 금액은 정산이
                      완료되거나 탈퇴 후 90일이 지나면 순차적으로 삭제돼요.
                      {'\n\n'}생성한 여행이 삭제되며, 참여자들은 여행방에 접근할
                      수 없어요.
                    </Text>
                  </View>
                  <View className="gap-4">
                    <Text className="text-caption-1 text-strong font-semibold">
                      다른 사용자에게 보이는 정보
                    </Text>
                    <Text className="text-caption-2 text-secondary">
                      여행방 내 닉네임은 {"'탈퇴한 사용자'"}로 표시되며, 정산에
                      필요한 최소한의 정보만 노출돼요.
                    </Text>
                  </View>
                </View>
              </>
            ) : (
              <>
                <GradientText
                  text="탈퇴하는 이유를 알려주세요. (선택)"
                  size="heading-1"
                  family="suit-semibold"
                  className="text-heading-1 font-semibold"
                  startColor={COLORS['gray-8']}
                  endColor="#43A0BF"
                  accessibilityRole="header"
                />
                <Text className="text-caption-1 text-sky-80 mt-10 font-medium">
                  더 좋은 Billit이 되도록 소중한 의견을 듣고 싶어요
                </Text>
                <View className="mt-36 gap-10">
                  {REASONS.map((reason) => (
                    <View key={reason.value}>
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{
                          checked: reasons.includes(reason.value),
                        }}
                        onPress={() => toggle(reason.value)}
                        className="flex-row items-center gap-10"
                      >
                        <Checkbox isChecked={reasons.includes(reason.value)} />
                        <Text className="text-label-1 text-primary font-semibold">
                          {reason.label}
                        </Text>
                      </Pressable>
                      {reason.value === 'ETC' ? (
                        <View className="border-gray-2 rounded-14 px-18 mt-12 h-[120px] border py-12">
                          <TextInput
                            accessibilityLabel="기타 탈퇴 사유"
                            accessibilityHint="최대 100자까지 입력할 수 있어요."
                            placeholder="이유를 적어주세요"
                            multiline
                            maxLength={OTHER_REASON_MAX_LENGTH}
                            value={otherText}
                            onChangeText={(value) => {
                              setOtherText(value);
                              if (value) {
                                setReasons((current) =>
                                  selectWithdrawalReason(current, 'ETC'),
                                );
                              }
                            }}
                            textAlignVertical="top"
                            className="text-body-2 text-primary flex-1 p-0"
                          />
                          <Text
                            accessibilityLabel={`${otherText.length}자 / 최대 ${OTHER_REASON_MAX_LENGTH}자`}
                            className="text-caption-2 text-secondary self-end font-semibold"
                          >
                            {otherText.length}/{OTHER_REASON_MAX_LENGTH}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  ))}
                </View>
              </>
            )}
            {error ? (
              <Text
                accessibilityRole="alert"
                className="text-red-alert-dark text-caption-1 mt-16"
              >
                {error}
              </Text>
            ) : null}
          </ScrollView>
          <View className="gap-16 px-24 pb-10 pt-8">
            {step === 0 ? (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isAgreed }}
                onPress={() => {
                  setAgreed(!isAgreed);
                  setAgreementNoticeKey(0);
                }}
                className="flex-row items-center gap-10"
              >
                <Checkbox isChecked={isAgreed} />
                <View className="shrink flex-row items-start gap-px">
                  <Text className="text-label-1 text-primary shrink font-semibold">
                    위 내용을 모두 확인했으며 이에 동의합니다.
                  </Text>
                  <WithdrawalRequiredIcon accessible={false} />
                </View>
              </Pressable>
            ) : null}
            <View className="flex-row gap-12">
              <Button
                label={step === 0 ? '다음에 할게요' : '이전'}
                variant="light"
                className="flex-1"
                onPress={() => {
                  if (step === 0) handleClose();
                  else setStep(0);
                }}
              />
              <Button
                label={step === 0 ? '다음' : '탈퇴하기'}
                variant={
                  step === 0 ? (isAgreed ? 'primary' : 'secondary') : 'error'
                }
                className="flex-1"
                accessibilityHint={
                  step === 0 && !isAgreed
                    ? '탈퇴 안내 내용을 확인하고 동의해 주세요.'
                    : undefined
                }
                onPress={handlePressNext}
              />
            </View>
          </View>
        </>
      )}
      <ConfirmDialog
        visible={isConfirming}
        title="Billit에서 탈퇴할까요?"
        description={
          '정말 탈퇴하시겠어요?\n탈퇴하면 더 이상 Billit을 사용할 수 없어요.'
        }
        cancelLabel="취소"
        confirmLabel="회원탈퇴"
        onCancel={() => setConfirming(false)}
        onConfirm={handleSubmit}
        isConfirming={mutation.isPending}
      />
      {agreementNoticeKey > 0 ? (
        <Toast
          key={agreementNoticeKey}
          message="탈퇴 안내 내용을 확인하고 동의해 주세요."
          onDismiss={() => setAgreementNoticeKey(0)}
        />
      ) : null}
    </SafeAreaView>
  );
}
