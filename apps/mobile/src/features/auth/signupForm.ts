import { z } from 'zod';

import { getClientInfo } from '@/lib/clientInfo';

import type { RegistrationTerms } from '@/features/auth/registrationInfoSchema';
import type { CompleteRegistrationRequest } from '@/features/auth/types';

export function createSignupFormSchema(requiredTermsIds: readonly string[]) {
  return z.object({
    isAgeEligible: z.literal(true, '만 18세 이상인지 확인해주세요.'),
    agreements: z
      .record(z.string(), z.boolean())
      .refine(
        (agreements) =>
          requiredTermsIds.every((termsId) => agreements[termsId] === true),
        '필수 약관에 동의해주세요.',
      ),
  });
}

export type SignupFormValues = z.infer<
  ReturnType<typeof createSignupFormSchema>
>;

export function toCompleteRegistrationRequest(
  form: SignupFormValues,
  terms: readonly RegistrationTerms[],
): CompleteRegistrationRequest {
  return {
    ...getClientInfo(),
    isAgeEligible: true,
    agreements: terms.map((term) => ({
      termsId: term.termsId,
      isAgreed: form.agreements[term.termsId] === true,
    })),
  };
}
