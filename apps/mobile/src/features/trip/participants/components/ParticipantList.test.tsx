import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { ParticipantList } from '@/features/trip/participants/components/ParticipantList';
import type { Participant, TripDetail } from '@/features/trip/tripDetailSchema';
import { Text } from '@/shared/ui/Text';

function participant(
  tripMemberId: string,
  overrides: Partial<Participant> = {},
): Participant {
  return {
    tripMemberId,
    memberId: tripMemberId,
    tripNickname: tripMemberId,
    role: 'MEMBER',
    participantStatus: 'MEMBER',
    shareAmountKrw: '0.00',
    ...overrides,
  };
}

const trip: TripDetail = {
  tripId: 'trip-1',
  name: '도쿄 여행',
  countryCode: 'JP',
  customCountryName: null,
  startDate: '2026-11-05',
  endDate: '2026-11-07',
  baseCurrency: 'JPY',
  memberCapacity: 4,
  registeredMemberCount: 2,
  status: 'UNCONFIRMED',
  myRole: 'ADMIN',
  participants: [
    participant('1', { tripNickname: '김예은', role: 'ADMIN' }),
    participant('2', {
      tripNickname: '나간 회원 1',
      participantStatus: 'LEFT',
    }),
    participant('3', {
      memberId: null,
      tripNickname: '탈퇴한 사용자 1',
      participantStatus: 'WITHDRAWN',
    }),
  ],
};

const handleAddGuest = jest.fn();
const handleEditParticipant = jest.fn();
const handleScrollOffsetChange = jest.fn();

let list: ReactTestRenderer;

afterEach(() => {
  act(() => list.unmount());
});

it('이전 참여자는 서버 닉네임만 표시한다', () => {
  act(() => {
    list = create(
      <ParticipantList
        trip={trip}
        emptyCount={0}
        canManage={false}
        onAddGuest={handleAddGuest}
        onEditParticipant={handleEditParticipant}
        onScrollOffsetChange={handleScrollOffsetChange}
      />,
    );
  });
  const texts = list.root
    .findAllByType(Text)
    .map((text) => [text.props.children].flat().join(''));

  expect(texts).toContain('나간 회원 1');
  expect(texts).toContain('탈퇴한 사용자 1');
  expect(texts.filter((text) => /\((나감|탈퇴)\)/.test(text))).toEqual([]);
});
