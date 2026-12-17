import { apiClient } from '@/lib/api';
import { getWithdrawalPreview, withdraw } from './withdrawalApi';

jest.mock('@/lib/api', () => ({
  apiClient: { get: jest.fn(), post: jest.fn() },
}));

beforeEach(() => jest.resetAllMocks());

it('여행별 미완료 송금 응답을 읽는다', async () => {
  const data = {
    incompleteTrips: [
      { tripId: '12', tripName: '오사카', incompleteTransferCount: 2 },
    ],
    affectedCreatedTripIds: ['12'],
  };
  jest.mocked(apiClient.get).mockResolvedValue({ data: { data } });
  await expect(getWithdrawalPreview()).resolves.toEqual(data);
  expect(apiClient.get).toHaveBeenCalledWith('/api/v1/me/withdrawal-preview');
});

it('선택한 사유를 탈퇴 요청에 보낸다', async () => {
  const request = { reasons: ['ETC' as const], otherReasonText: '의견' };
  await withdraw(request);
  expect(apiClient.post).toHaveBeenCalledWith('/api/v1/me/withdrawal', request);
});

it('404 응답을 예시 데이터로 대체하지 않고 오류를 전달한다', async () => {
  const error = { isAxiosError: true, response: { status: 404 } };
  jest.mocked(apiClient.get).mockRejectedValue(error);
  await expect(getWithdrawalPreview()).rejects.toBe(error);
});

it('다른 조회 오류는 감추지 않는다', async () => {
  const error = { isAxiosError: true, response: { status: 500 } };
  jest.mocked(apiClient.get).mockRejectedValue(error);
  await expect(getWithdrawalPreview()).rejects.toBe(error);
});
