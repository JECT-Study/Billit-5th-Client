import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, View } from 'react-native';

import type { Me } from '@/features/settings/meSchema';
import { SOCIAL_PROVIDER_LABELS } from '@/features/settings/settingsDisplay';
import { UserFillIcon } from '@/shared/ui/icons';
import { SelectionChip } from '@/shared/ui/SelectionChip';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type SettingsProfileCardProps = {
  profile: Me | undefined;
  onPressAvatar: () => void;
  isAvatarDisabled?: boolean;
  isAvatarUploading?: boolean;
};

export function SettingsProfileCard({
  profile,
  onPressAvatar,
  isAvatarDisabled = false,
  isAvatarUploading = false,
}: SettingsProfileCardProps) {
  const isDisabled = !profile || isAvatarDisabled;

  function handlePressAvatar() {
    onPressAvatar();
  }

  return (
    <View className="h-[50px] flex-row items-center justify-between px-24">
      <View className="flex-1 flex-row items-center gap-12">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="프로필 사진 변경"
          accessibilityState={{ disabled: isDisabled, busy: isAvatarUploading }}
          disabled={isDisabled}
          onPress={handlePressAvatar}
          hitSlop={6}
          className="bg-gray-3 h-32 w-32 items-center justify-center overflow-hidden rounded-full"
        >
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
          {isAvatarUploading ? (
            <View className="absolute inset-0 items-center justify-center bg-black/40">
              <ActivityIndicator size="small" color={COLORS.white} />
            </View>
          ) : null}
        </Pressable>
        {profile ? (
          <Text
            numberOfLines={1}
            className="text-gray-8 text-title-3 shrink font-bold"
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
