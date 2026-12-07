import { apiClient } from '@/lib/api';
import {
  exchangeRateListQuerySchema,
  exchangeRateListResponseSchema,
  personalRateSchema,
  referenceExchangeRateSchema,
  type ExchangeRateCurrency,
  type ExchangeRateInput,
  type ExchangeRateListQuery,
  type ExchangeRateListResponse,
  type PersonalRate,
  type ReferenceExchangeRate,
} from '@/features/exchangeRate/exchangeRateSchema';

function getExchangeRatesPath(tripId: string) {
  return `/api/v1/trips/${encodeURIComponent(tripId)}/exchange-rates`;
}

export async function getReferenceExchangeRate(
  currency: ExchangeRateCurrency,
  paidDate: string,
): Promise<ReferenceExchangeRate> {
  const response = await apiClient.get<{ data: unknown }>(
    '/api/v1/reference-exchange-rates',
    { params: { currency, paidDate } },
  );
  const rate = referenceExchangeRateSchema.parse(response.data.data);
  if (rate.currency !== currency)
    throw new Error('환율 통화가 일치하지 않습니다.');
  return rate;
}

export async function getExchangeRates(
  tripId: string,
  query: ExchangeRateListQuery = {},
): Promise<ExchangeRateListResponse> {
  const params = exchangeRateListQuerySchema.parse(query);
  const response = await apiClient.get<unknown>(getExchangeRatesPath(tripId), {
    params,
  });
  return exchangeRateListResponseSchema.parse(response.data);
}

const ALL_PAGES_SIZE = 100;

export async function getAllExchangeRates(
  tripId: string,
  currency: ExchangeRateCurrency,
): Promise<PersonalRate[]> {
  const records: PersonalRate[] = [];
  for (let page = 0; ; page += 1) {
    const response = await getExchangeRates(tripId, {
      currency,
      page,
      size: ALL_PAGES_SIZE,
    });
    records.push(...response.data);
    if (!response.page.hasNext || response.data.length === 0) return records;
  }
}

export async function createExchangeRate(
  tripId: string,
  input: ExchangeRateInput,
): Promise<PersonalRate> {
  const response = await apiClient.post<{ data: unknown }>(
    getExchangeRatesPath(tripId),
    input,
  );
  return personalRateSchema.parse(response.data.data);
}

export async function deleteExchangeRate(
  tripId: string,
  exchangeRateId: string,
): Promise<void> {
  await apiClient.delete(
    `${getExchangeRatesPath(tripId)}/${encodeURIComponent(exchangeRateId)}`,
  );
}
