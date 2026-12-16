export const meKeys = {
  all: ['me'] as const,
  profile: () => [...meKeys.all, 'profile'] as const,
  notificationSettings: () => [...meKeys.all, 'notification-settings'] as const,
  optionalConsents: () => [...meKeys.all, 'optional-consents'] as const,
};
