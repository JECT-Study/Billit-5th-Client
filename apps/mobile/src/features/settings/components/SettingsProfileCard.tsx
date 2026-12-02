import { Image } from 'expo-image';
import { View } from 'react-native';

import type { Me } from '@/features/settings/meSchema';
import { SOCIAL_PROVIDER_LABELS } from '@/features/settings/settingsDisplay';
import { UserFillIcon } from '@/shared/ui/icons';
import { SelectionChip } from '@/shared/ui/SelectionChip';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type SettingsProfileCardProps = {
  profile: Me | undefined;
};

export function SettingsProfileCard({ profile }: SettingsProfileCardProps) {
  return (
    <View className="h-[50px] flex-row items-center justify-between px-24">
      <View className="flex-1 flex-row items-center gap-12">
        <View className="bg-gray-3 h-32 w-32 items-center justify-center overflow-hidden rounded-full">
          {profile?.profileImageUrl ? (
            <Image
              source={{ uri: profile.profileImageUrl }}
              accessibilityIgnoresInvertColors
              className="h-32 w-32"
              contentFit="cover"
            />
          ) : (
            <UserFillIcon size={16} color={COLORS.white} />
          )}
        </View>
        {profile ? (
          <Text
            numberOfLines={1}
            className="text-gray-8 text-heading-2 shrink font-semibold"
          >
            {profile.nickname}
          </Text>
        ) : null}
      </View>
      {profile ? (
        <SelectionChip
          label={SOCIAL_PROVIDER_LABELS[profile.socialProvider]}
          tone="stroke"
        />
      ) : null}
    </View>
  );
}
