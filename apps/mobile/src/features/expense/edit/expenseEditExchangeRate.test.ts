import {
  getEditExchangeRate,
  shouldFetchEditReferenceRate,
} from './expenseEditExchangeRate';

const autoInitial = {
  currency: 'USD' as const,
  paidDate: '2026-11-12',
  payerId: 'payer-me',
  exchangeRate: '1500.00',
  exchangeRateSource: 'AUTO' as const,
  exchangeRateOrigin: { provider: 'ECB', baseDate: '2026-11-11' },
};
const manualInitial = {
  ...autoInitial,
  exchangeRate: '1400.00',
  exchangeRateSource: 'MANUAL' as const,
  exchangeRateOrigin: null,
};
const reference = {
  rate: '1450.00',
  provider: 'ECB',
  baseDate: '2026-11-07',
};

describe('shouldFetchEditReferenceRate', () => {
  it('통화와 결제일이 저장된 값 그대로면 조회하지 않는다', () => {
    expect(
      shouldFetchEditReferenceRate({
        initial: autoInitial,
        currency: 'USD',
        paidDate: '2026-11-12',
        payerId: 'payer-me',
      }),
    ).toBe(false);
  });

  it('통화나 결제일을 바꾸면 조회하고, 원화는 조회하지 않는다', () => {
    expect(
      shouldFetchEditReferenceRate({
        initial: autoInitial,
        currency: 'EUR',
        paidDate: '2026-11-12',
        payerId: 'payer-me',
      }),
    ).toBe(true);
    expect(
      shouldFetchEditReferenceRate({
        initial: autoInitial,
        currency: 'USD',
        paidDate: '2026-11-10',
        payerId: 'payer-me',
      }),
    ).toBe(true);
    expect(
      shouldFetchEditReferenceRate({
        initial: autoInitial,
        currency: 'KRW',
        paidDate: '2026-11-10',
        payerId: 'payer-me',
      }),
    ).toBe(false);
  });
});

describe('shouldFetchEditReferenceRate 결제자', () => {
  it('결제자를 바꾸면 조회하고, 원래 결제자로 되돌리면 조회하지 않는다', () => {
    expect(
      shouldFetchEditReferenceRate({
        initial: autoInitial,
        currency: 'USD',
        paidDate: '2026-11-12',
        payerId: 'payer-other',
      }),
    ).toBe(true);
    expect(
      shouldFetchEditReferenceRate({
        initial: autoInitial,
        currency: 'USD',
        paidDate: '2026-11-12',
        payerId: 'payer-me',
      }),
    ).toBe(false);
  });
});

describe('getEditExchangeRate', () => {
  it('자동 환율 지출을 그대로 두면 저장된 환율과 출처를 쓴다', () => {
    expect(
      getEditExchangeRate({
        initial: autoInitial,
        currency: 'USD',
        paidDate: '2026-11-12',
        payerId: 'payer-me',
        manualRate: null,
        referenceRate: undefined,
      }),
    ).toEqual({
      exchangeRate: '1500.00',
      shouldFetchReference: false,
      isManualRateChanged: false,
      isRateAuto: true,
      rateOrigin: { provider: 'ECB', baseDate: '2026-11-11' },
    });
  });

  it('결제일을 바꾸면 다시 조회한 기준 환율과 출처를 쓴다', () => {
    expect(
      getEditExchangeRate({
        initial: autoInitial,
        currency: 'USD',
        paidDate: '2026-11-08',
        payerId: 'payer-me',
        manualRate: null,
        referenceRate: reference,
      }),
    ).toMatchObject({
      exchangeRate: '1450.00',
      shouldFetchReference: true,
      isRateAuto: true,
      rateOrigin: { provider: 'ECB', baseDate: '2026-11-07' },
    });
  });

  it('기준 환율을 받기 전이면 환율이 비어 있고 자동이 아니다', () => {
    expect(
      getEditExchangeRate({
        initial: autoInitial,
        currency: 'EUR',
        paidDate: '2026-11-12',
        payerId: 'payer-me',
        manualRate: null,
        referenceRate: undefined,
      }),
    ).toMatchObject({ exchangeRate: '', isRateAuto: false, rateOrigin: null });
  });

  it('자동 환율과 다르게 고치면 MANUAL이 되고 출처를 쓰지 않는다', () => {
    expect(
      getEditExchangeRate({
        initial: autoInitial,
        currency: 'USD',
        paidDate: '2026-11-12',
        payerId: 'payer-me',
        manualRate: '1510.00',
        referenceRate: undefined,
      }),
    ).toMatchObject({
      exchangeRate: '1510.00',
      isManualRateChanged: true,
      isRateAuto: false,
      rateOrigin: null,
    });
  });

  it('자동 환율과 같은 값으로 고치면 자동을 유지한다', () => {
    expect(
      getEditExchangeRate({
        initial: autoInitial,
        currency: 'USD',
        paidDate: '2026-11-12',
        payerId: 'payer-me',
        manualRate: '1500',
        referenceRate: undefined,
      }),
    ).toMatchObject({ isManualRateChanged: false, isRateAuto: true });
  });

  it('직접 입력 환율 지출을 그대로 두면 저장된 환율로 MANUAL을 유지한다', () => {
    expect(
      getEditExchangeRate({
        initial: manualInitial,
        currency: 'USD',
        paidDate: '2026-11-12',
        payerId: 'payer-me',
        manualRate: null,
        referenceRate: undefined,
      }),
    ).toEqual({
      exchangeRate: '1400.00',
      shouldFetchReference: false,
      isManualRateChanged: false,
      isRateAuto: false,
      rateOrigin: null,
    });
  });

  it('직접 입력 환율 지출도 결제일을 바꾸면 기준 환율로 자동이 된다', () => {
    expect(
      getEditExchangeRate({
        initial: manualInitial,
        currency: 'USD',
        paidDate: '2026-11-08',
        payerId: 'payer-me',
        manualRate: null,
        referenceRate: reference,
      }),
    ).toMatchObject({ exchangeRate: '1450.00', isRateAuto: true });
  });

  it('직접 입력 환율 지출도 결제자를 바꾸면 결제일 기준 환율로 자동이 된다', () => {
    expect(
      getEditExchangeRate({
        initial: manualInitial,
        currency: 'USD',
        paidDate: '2026-11-12',
        payerId: 'payer-other',
        manualRate: null,
        referenceRate: reference,
      }),
    ).toEqual({
      exchangeRate: '1450.00',
      shouldFetchReference: true,
      isManualRateChanged: false,
      isRateAuto: true,
      rateOrigin: { provider: 'ECB', baseDate: '2026-11-07' },
    });
  });

  it('결제자를 바꾸고 기준 환율을 받기 전이면 저장된 직접 입력 환율을 쓰지 않는다', () => {
    expect(
      getEditExchangeRate({
        initial: manualInitial,
        currency: 'USD',
        paidDate: '2026-11-12',
        payerId: 'payer-other',
        manualRate: null,
        referenceRate: undefined,
      }),
    ).toMatchObject({ exchangeRate: '', isRateAuto: false });
  });

  it('원화는 1.00 고정이고 자동이 아니다', () => {
    expect(
      getEditExchangeRate({
        initial: autoInitial,
        currency: 'KRW',
        paidDate: '2026-11-12',
        payerId: 'payer-me',
        manualRate: null,
        referenceRate: reference,
      }),
    ).toEqual({
      exchangeRate: '1.00',
      shouldFetchReference: false,
      isManualRateChanged: false,
      isRateAuto: false,
      rateOrigin: null,
    });
  });
});
