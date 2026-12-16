import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import { UserFillIcon } from '@/shared/ui/icons';
import { COLORS } from '@/theme/theme.generated';

const ICON_SIZES = { 24: 12, 28: 18, 32: 16 } as const;

const TONES = {
  default: { background: COLORS['gray-3'], icon: COLORS.white },
  subtle: { background: COLORS['gray-2'], icon: COLORS['gray-4'] },
} as const;

type ProfileAvatarProps = {
  imageUrl: string | null | undefined;
  size: keyof typeof ICON_SIZES;
  tone?: keyof typeof TONES;
  boxShadow?: string;
};

export function ProfileAvatar({
  imageUrl,
  size,
  tone = 'default',
  boxShadow,
}: ProfileAvatarProps) {
  // 새 주소를 받으면 다시 그리도록 실패 여부 대신 실패한 주소를 기억한다.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { background, icon } = TONES[tone];

  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: background,
        boxShadow,
      }}
    >
      {imageUrl && imageUrl !== failedUrl ? (
        <Image
          // 임시 주소는 조회할 때마다 서명이 바뀌므로 서명을 뺀 주소로 캐시한다.
          source={{ uri: imageUrl, cacheKey: imageUrl.split('?')[0] }}
          accessibilityIgnoresInvertColors
          contentFit="cover"
          style={{ width: size, height: size }}
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        <UserFillIcon size={ICON_SIZES[size]} color={icon} />
      )}
    </View>
  );
}
