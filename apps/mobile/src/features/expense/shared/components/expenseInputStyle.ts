import { FONT_SIZE } from '@/theme/theme.generated';

// iOS의 TextInput은 lineHeight가 있으면 글자와 플레이스홀더의 세로 위치가 어긋난다.
// 그래서 lineHeight 없이 높이 28로 두고, 부모(h-48, items-center)가 가운데 정렬한다.
export const EXPENSE_INPUT_TEXT_STYLE = {
  fontSize: FONT_SIZE['body-2'][0],
  letterSpacing: FONT_SIZE['body-2'][1].letterSpacing,
  height: 28,
  padding: 0,
  margin: 0,
  includeFontPadding: false,
  textAlignVertical: 'center',
} as const;
