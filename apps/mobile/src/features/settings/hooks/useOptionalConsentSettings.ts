import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useOptionalConsentsQuery } from '@/features/settings/hooks/useOptionalConsentsQuery';
import { useUpdateOptionalConsentsMutation } from '@/features/settings/hooks/useUpdateOptionalConsentsMutation';
import { meKeys } from '@/features/settings/meKeys';
import {
  OPTIONAL_CONSENT_SAVE_FAILURE_MESSAGE,
  type OptionalConsentField,
} from '@/features/settings/optionalConsentItems';
import type { OptionalConsents } from '@/features/settings/optionalConsentsSchema';

export function useOptionalConsentSettings(onError: (message: string) => void) {
  const queryClient = useQueryClient();
  const consentsQuery = useOptionalConsentsQuery();
  const updateConsents = useUpdateOptionalConsentsMutation();
  const [savingFields, setSavingFields] = useState<
    readonly OptionalConsentField[]
  >([]);
  const [dialogField, setDialogField] = useState<OptionalConsentField | null>(
    null,
  );

  function setField(field: OptionalConsentField, isAgreed: boolean) {
    queryClient.setQueryData<OptionalConsents>(
      meKeys.optionalConsents(),
      (consents) => consents && { ...consents, [field]: isAgreed },
    );
  }

  function readField(field: OptionalConsentField) {
    return queryClient.getQueryData<OptionalConsents>(
      meKeys.optionalConsents(),
    )?.[field];
  }

  async function save(field: OptionalConsentField, isAgreed: boolean) {
    const isPreviouslyAgreed = readField(field);
    if (isPreviouslyAgreed === undefined || savingFields.includes(field))
      return;
    setSavingFields((fields) => [...fields, field]);
    setField(field, isAgreed);
    try {
      await updateConsents.mutateAsync({ [field]: isAgreed });
    } catch {
      // 실패 뒤 다시 조회한 서버 값이 먼저 들어왔으면 그 값을 둔다.
      if (readField(field) === isAgreed) setField(field, isPreviouslyAgreed);
      onError(OPTIONAL_CONSENT_SAVE_FAILURE_MESSAGE);
    } finally {
      setSavingFields((fields) => fields.filter((item) => item !== field));
    }
  }

  async function handleChange(field: OptionalConsentField, isAgreed: boolean) {
    if (!isAgreed) {
      await save(field, false);
      return;
    }
    if (readField(field) === undefined || savingFields.includes(field)) return;
    setDialogField(field);
  }

  async function handleAgreeDialog() {
    if (!dialogField) return;
    setDialogField(null);
    await save(dialogField, true);
  }

  function handleCancelDialog() {
    setDialogField(null);
  }

  return {
    consentsQuery,
    savingFields,
    dialogField,
    handleChange,
    handleAgreeDialog,
    handleCancelDialog,
  };
}
