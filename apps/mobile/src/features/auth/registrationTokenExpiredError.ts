import { ExpectedError } from '@/lib/expectedError';

export class RegistrationTokenExpiredError extends ExpectedError {
  constructor() {
    super('가입 시간이 만료됐어요');
    this.name = 'RegistrationTokenExpiredError';
  }
}
