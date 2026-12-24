import {
  exchangeRateCurrencySchema,
  exchangeRateFormSchema,
  exchangeRateInputSchema,
  exchangeRateListQuerySchema,
  personalRateSchema,
  referenceExchangeRateSchema,
} from './exchangeRateSchema';

const referenceRate = {
  currency: 'JPY',
  rate: '9.12',
  provider: 'ECB',
  baseDate: '2026-11-05',
};

const input = {
  currency: 'JPY',
  rate: '9.12',
  exchangeMethod: 'CASH',
  exchangeDate: '2026-11-05',
};

it('기준 환율의 통화, 금액 형식과 기준일을 확인한다', () => {
  expect(referenceExchangeRateSchema.safeParse(referenceRate).success).toBe(
    true,
  );
  expect(
    referenceExchangeRateSchema.safeParse({ ...referenceRate, currency: 'KRW' })
      .success,
  ).toBe(false);
  expect(
    referenceExchangeRateSchema.safeParse({ ...referenceRate, rate: '9.1' })
      .success,
  ).toBe(false);
  expect(
    referenceExchangeRateSchema.safeParse({
      ...referenceRate,
      baseDate: '2026-02-30',
    }).success,
  ).toBe(false);
  expect(
    referenceExchangeRateSchema.safeParse({ ...referenceRate, provider: '   ' })
      .success,
  ).toBe(false);
  expect(
    referenceExchangeRateSchema.safeParse({
      ...referenceRate,
      provider: 'E'.repeat(51),
    }).success,
  ).toBe(false);
});

it('환율 통화는 원화를 제외한 네 통화만 허용한다', () => {
  expect(exchangeRateCurrencySchema.options).toEqual([
    'JPY',
    'USD',
    'EUR',
    'CNY',
  ]);
  expect(exchangeRateCurrencySchema.safeParse('KRW').success).toBe(false);
});

it.each(['0.01', '9.12', '9999999999.99'])(
  '환율 입력 %s는 허용한다',
  (rate) => {
    expect(exchangeRateInputSchema.safeParse({ ...input, rate }).success).toBe(
      true,
    );
  },
);

it.each(['0.00', '9.1', '9.123', '10000000000.00', '09.12', '-1.00', ''])(
  '환율 입력 %s는 거절한다',
  (rate) => {
    expect(exchangeRateInputSchema.safeParse({ ...input, rate }).success).toBe(
      false,
    );
  },
);

it('환전 수단과 환전 일시 형식을 확인한다', () => {
  expect(
    exchangeRateInputSchema.safeParse({ ...input, exchangeMethod: 'CARD' })
      .success,
  ).toBe(false);
  expect(
    exchangeRateInputSchema.safeParse({ ...input, exchangeDate: '2026-11-31' })
      .success,
  ).toBe(false);
  expect(
    exchangeRateInputSchema.safeParse({ ...input, currency: 'KRW' }).success,
  ).toBe(false);
});

it('목록 조회 조건은 기본 페이지 값을 채우고 크기 범위를 확인한다', () => {
  expect(exchangeRateListQuerySchema.parse({})).toEqual({ page: 0, size: 20 });
  expect(exchangeRateListQuerySchema.safeParse({ size: 0 }).success).toBe(
    false,
  );
  expect(exchangeRateListQuerySchema.safeParse({ size: 101 }).success).toBe(
    false,
  );
  expect(
    exchangeRateListQuerySchema.safeParse({ currency: 'KRW' }).success,
  ).toBe(false);
});

it('내 환율 응답 항목을 확인한다', () => {
  const item = {
    ...input,
    exchangeRateId: '5',
    createdAt: '2026-11-05T03:00:00Z',
  };
  expect(personalRateSchema.safeParse(item).success).toBe(true);
  expect(
    personalRateSchema.safeParse({ ...item, exchangeRateId: 5 }).success,
  ).toBe(false);
});

it('등록 폼은 외화와 원화 금액으로 계산한 환율이 유효해야 통과한다', () => {
  const form = {
    currency: 'USD',
    exchangeMethod: 'TRAVEL_CARD',
    exchangeDate: '2026-11-05',
    foreignAmount: '100',
    krwAmount: '145000',
  };
  expect(exchangeRateFormSchema.safeParse(form).success).toBe(true);
  expect(
    exchangeRateFormSchema.safeParse({ ...form, foreignAmount: '0' }).success,
  ).toBe(false);
  expect(
    exchangeRateFormSchema.safeParse({ ...form, krwAmount: '' }).success,
  ).toBe(false);
  expect(
    exchangeRateFormSchema.safeParse({ ...form, krwAmount: '1.234' }).success,
  ).toBe(false);
});
