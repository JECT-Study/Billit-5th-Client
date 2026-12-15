import { apiClient } from '@/lib/api';

import {
  meSchema,
  profileImageResponseSchema,
  type Me,
} from '@/features/settings/meSchema';

const mePath = '/api/v1/me';
const profileImagePath = `${mePath}/profile-image`;

export type ProfileImage = {
  uri: string;
  mimeType: string;
  fileName: string;
};

export async function getMe(): Promise<Me> {
  const response = await apiClient.get<{ data: unknown }>(mePath);
  return meSchema.parse(response.data.data);
}

export async function changeProfileImage(image: ProfileImage) {
  const form = new FormData();
  form.append('image', {
    uri: image.uri,
    type: image.mimeType,
    name: image.fileName,
  } as unknown as Blob);
  const response = await apiClient.put<{ data: unknown }>(
    profileImagePath,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return profileImageResponseSchema.parse(response.data.data);
}
