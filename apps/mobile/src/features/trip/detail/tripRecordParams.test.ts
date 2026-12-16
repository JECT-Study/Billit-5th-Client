import { parseTripRecordParams } from './tripRecordParams';

const DEFAULT_STATE = { tab: 'EXPENSE', settlementStatus: undefined };

it('정산 탭과 취소 필터로 연다', () => {
  expect(
    parseTripRecordParams({
      recordTab: 'SETTLEMENT',
      settlementStatus: 'CANCELED',
    }),
  ).toEqual({ tab: 'SETTLEMENT', settlementStatus: 'CANCELED' });
});

it('값이 없으면 지출 탭, 전체 필터로 연다', () => {
  expect(parseTripRecordParams({})).toEqual(DEFAULT_STATE);
});

it.each(['settlement', 'UNKNOWN', '', ['SETTLEMENT', 'EXPENSE']])(
  '탭 값이 잘못되면(%p) 지출 탭, 전체 필터로 연다',
  (recordTab) => {
    expect(
      parseTripRecordParams({ recordTab, settlementStatus: 'CANCELED' }),
    ).toEqual(DEFAULT_STATE);
  },
);

it('정산 상태가 없으면 정산 탭, 전체 필터로 연다', () => {
  expect(parseTripRecordParams({ recordTab: 'SETTLEMENT' })).toEqual({
    tab: 'SETTLEMENT',
    settlementStatus: undefined,
  });
});

it.each(['canceled', 'DRAFT', '', ['CANCELED', 'COMPLETED']])(
  '정산 상태가 잘못되면(%p) 지출 탭, 전체 필터로 연다',
  (settlementStatus) => {
    expect(
      parseTripRecordParams({ recordTab: 'SETTLEMENT', settlementStatus }),
    ).toEqual(DEFAULT_STATE);
  },
);
