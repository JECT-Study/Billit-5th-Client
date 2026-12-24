import { View } from 'react-native';

import { AsteriskFillIcon } from '@/shared/ui/icons';
import { COLORS } from '@/theme/theme.generated';

export function RequiredMark() {
  return (
    // 아이콘이 24px 캔버스를 거의 채워서, 9px 자리에 그대로 그리면 디자인보다 커진다.
    <View
      accessible={false}
      className="items-center justify-center"
      style={{ width: 9, height: 9 }}
    >
      <AsteriskFillIcon size={7.4} color={COLORS['red-alert-dark']} />
    </View>
  );
}
