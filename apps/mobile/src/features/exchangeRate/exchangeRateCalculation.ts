import type {
  ExchangeRateCurrency,
  PersonalRate,
} from '@/features/exchangeRate/exchangeRateSchema';
import type { Currency } from '@/shared/currency';

const MAX_RATE_INTEGER_DIGITS = 10;

function parseCents(value: string): bigint | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) return null;
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? '').padEnd(2, '0'));
}

export function calculateExchangeRate(
  krwAmount: string,
  foreignAmount: string,
): string | null {
  const krw = parseCents(krwAmount);
  const foreign = parseCents(foreignAmount);
  if (krw === null || foreign === null || foreign === 0n) return null;
  const rateCents = (krw * 200n + foreign) / (foreign * 2n);
  if (rateCents === 0n) return null;
  const integerPart = rateCents / 100n;
  if (integerPart.toString().length > MAX_RATE_INTEGER_DIGITS) return null;
  return `${integerPart}.${String(rateCents % 100n).padStart(2, '0')}`;
}

function compareLatest(a: PersonalRate, b: PersonalRate) {
  if (a.createdAt !== b.createdAt)
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  if (/^\d+$/.test(a.exchangeRateId) && /^\d+$/.test(b.exchangeRateId)) {
    const diff = BigInt(b.exchangeRateId) - BigInt(a.exchangeRateId);
    return diff > 0n ? 1 : diff < 0n ? -1 : 0;
  }
  return b.exchangeRateId.localeCompare(a.exchangeRateId);
}

export function selectDefaultExchangeRate(
  records: PersonalRate[],
  { currency, paidDate }: { currency: ExchangeRateCurrency; paidDate: string },
): PersonalRate | null {
  const sameCurrency = records
    .filter((record) => record.currency === currency)
    .sort(compareLatest);
  return (
    sameCurrency.find((record) => record.exchangeDate === paidDate) ??
    sameCurrency[0] ??
    null
  );
}

export function canUsePersonalExchangeRate(
  currency: Currency | undefined,
  {
    isPayerMe,
    paymentMethod,
  }: { isPayerMe: boolean; paymentMethod: 'CASH' | 'CARD' | 'TRAVEL_CARD' },
): currency is ExchangeRateCurrency {
  return (
    isPayerMe &&
    paymentMethod !== 'CARD' &&
    currency !== undefined &&
    currency !== 'KRW'
  );
}
