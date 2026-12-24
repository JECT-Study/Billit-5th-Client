import { GradientText } from '@/shared/ui/GradientText';
import { COLORS, TEXT_COLORS } from '@/theme/theme.generated';

type OnboardingTitleProps = {
  title: string;
};

export function OnboardingTitle({ title }: OnboardingTitleProps) {
  return (
    <GradientText
      text={title}
      size="title-3"
      family="suit-bold"
      className="text-title-3 font-bold"
      startColor={TEXT_COLORS.primary}
      endColor={COLORS['teal-gradient-end']}
      accessibilityRole="header"
    />
  );
}
