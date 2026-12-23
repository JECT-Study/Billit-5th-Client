import { Pressable, View } from 'react-native';

import AsteriskSvg from '@/assets/images/signup/asterisk.svg';
import { Checkbox } from '@/shared/ui/Checkbox';
import { CaretRightMdIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type SignupAgreementRowProps = {
  label: string;
  // 같은 문구의 줄이 여러 개일 때 스크린 리더가 구분해 읽을 이름
  accessibilityContext?: string;
  caption?: string;
  isEmphasized?: boolean;
  // 줄 간격이 좁으면 위아래 터치 영역이 겹치지 않게 줄인다.
  verticalHitSlop?: number;
  isRequired: boolean;
  isChecked: boolean;
  onToggle: () => void;
  // 없으면 오른쪽 화살표를 그리지 않고 자리만 비워 둔다.
  onPressDetail?: () => void;
};

export function SignupAgreementRow({
  label,
  accessibilityContext,
  caption,
  isEmphasized = false,
  verticalHitSlop = 9,
  isRequired,
  isChecked,
  onToggle,
  onPressDetail,
}: SignupAgreementRowProps) {
  const accessibilityName = accessibilityContext
    ? `${accessibilityContext} ${label}`
    : label;
  const hitSlop = { top: verticalHitSlop, bottom: verticalHitSlop };

  function handlePressToggle() {
    onToggle();
  }

  function handlePressDetail() {
    onPressDetail?.();
  }

  return (
    <View className="min-h-24 flex-row items-center justify-between">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`${accessibilityName}, ${isRequired ? '필수' : '선택'}`}
        accessibilityState={{ checked: isChecked }}
        hitSlop={hitSlop}
        onPress={handlePressToggle}
        className="flex-1 flex-row items-center gap-10"
      >
        <Checkbox isChecked={isChecked} />
        {/* Figma 기준 라벨과 별표 사이 1px. 1px 간격 토큰이 없어 style로 둔다 */}
        <View className="shrink gap-2">
          <View className="flex-row items-start" style={{ gap: 1 }}>
            <Text
              numberOfLines={1}
              className={`text-label-1 shrink ${isEmphasized ? 'text-strong font-semibold' : 'text-gray-7 font-medium'}`}
            >
              {isRequired ? label : `${label} (선택)`}
            </Text>
            {isRequired && <RequiredMark />}
          </View>
          {caption ? (
            <Text className="text-caption-1 text-secondary font-normal">
              {caption}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {onPressDetail ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityName} 내용 보기`}
          hitSlop={{ ...hitSlop, left: 9, right: 9 }}
          onPress={handlePressDetail}
          className="ml-10"
        >
          <CaretRightMdIcon color={COLORS['icon-inactive']} />
        </Pressable>
      ) : (
        <View className="ml-10 h-24 w-24" />
      )}
    </View>
  );
}

function RequiredMark() {
  return <AsteriskSvg width={9} height={9} />;
}
