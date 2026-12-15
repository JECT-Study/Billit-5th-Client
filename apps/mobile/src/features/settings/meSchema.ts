import { z } from 'zod';

export const socialProviderSchema = z.enum(['GOOGLE', 'APPLE', 'KAKAO']);

export const meSchema = z.object({
  memberId: z.string(),
  nickname: z.string(),
  profileImageUrl: z.string().nullable(),
  socialProvider: socialProviderSchema,
});

export type SocialProvider = z.infer<typeof socialProviderSchema>;
export type Me = z.infer<typeof meSchema>;

export const profileImageResponseSchema = z.object({
  profileImageUrl: z.string(),
});
