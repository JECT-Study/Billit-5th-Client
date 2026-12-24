import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { TripFeaturedCard } from '@/features/trip/list/components/TripFeaturedCard';
import type { TripListItem } from '@/features/trip/list/tripListSchema';
import { COLORS, RADIUS, SHADOW } from '@/theme/theme.generated';

const CARD_HEIGHT = 172;
// Figma: 뒤에 깔린 카드는 -5.07° 기울고 왼쪽으로 10px 치우친다 (3227:83943)
const BACKDROP_ROTATION = '-5.07deg';
const BACKDROP_OFFSET_X = -10;
// 이만큼 끌거나 빠르게 던지면 다음 카드로 넘어간다
const SWIPE_DISTANCE = 80;
const SWIPE_VELOCITY = 0.6;
// 앞 카드를 이만큼 끌면 뒤 카드가 완전히 앞 자리로 올라온다
const FULL_PROGRESS_DISTANCE = 140;
const SWIPE_OUT_DURATION = 220;
const BACKDROP_SPREAD_DURATION = 200;

type TripCardStackProps = {
  trips: TripListItem[];
  onPressInTrip: (trip: TripListItem) => void;
  onPressTrip: (trip: TripListItem) => void;
};

/**
 * 진행중 여행 카드 덱.
 * - 1장: 카드만 보여준다 (뒤 레이어, 스와이프 없음)
 * - 2장 이상: 앞 카드 뒤에 기울어진 카드 레이어가 깔리고, 옆으로 넘기면
 *   앞 카드가 밀려나면서 뒤 카드가 앞으로 올라온다.
 * - 넘긴 뒤에는 새 뒤 레이어가 앞 카드 뒤에서 기울어진 자리로 펼쳐진다.
 * - 카드는 여행마다 하나의 뷰(key=tripId)로 그리고 역할(앞/다음/이전)에 따라 스타일만 바꾼다.
 *   넘긴 뒤에도 보이던 미리보기 뷰가 그대로 앞 카드가 되어, 패턴 SVG를 다시 그리며 깜빡이지 않는다.
 */
// 넘길 때마다 화면 전체가 다시 그려지면 전환이 끊겨 보여서 인덱스는 덱 안에서만 관리한다.
// 새로고침 때 처음 카드로 돌리려면 부모가 key를 바꿔 다시 마운트한다.
export function TripCardStack({
  trips,
  onPressInTrip,
  onPressTrip,
}: TripCardStackProps) {
  const { width: screenWidth } = useWindowDimensions();
  // 넘길 때 새 인덱스와 함께 새 dragX를 넣어, 새 카드 내용과 가운데 위치가 한 번에 그려지게 한다.
  // 기존 dragX를 setValue(0)으로 되돌리면 위치가 내용보다 먼저 반영돼 넘긴 카드가 한 프레임 보인다.
  const [deck, setDeck] = useState(() => ({
    index: 0,
    dragX: new Animated.Value(0),
  }));
  const { dragX } = deck;
  const [backdropEntry] = useState(() => new Animated.Value(1));
  const [swapping] = useState(() => new Animated.Value(0));
  const isSwappingRef = useRef(false);
  const count = trips.length;
  const activeIndex = Math.min(deck.index, Math.max(count - 1, 0));
  const trip = trips[activeIndex];
  const hasStack = count > 1;
  const visibleCards = getVisibleCards(count, activeIndex);

  // 네이티브로 펼치는 중에 다시 그려져도 JS 쪽 값이 따라와 있어야 뒤 레이어가 튀지 않는다
  useEffect(() => {
    const id = backdropEntry.addListener(() => {});
    return () => backdropEntry.removeListener(id);
  }, [backdropEntry]);

  // 새 dragX는 0이라 뒤 레이어 기울기가 swapping과 무관해졌으므로 여기서 되돌려도 안전하다
  useEffect(() => {
    swapping.setValue(0);
    isSwappingRef.current = false;
  }, [dragX, swapping]);

  const panResponder = useMemo(
    () =>
      // isSwappingRef는 렌더링이 아니라 제스처 핸들러 안에서만 읽는다.
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        // 세로 스크롤은 그대로 두고, 가로로 확실히 움직일 때만 가져온다
        onMoveShouldSetPanResponder: (_event, gesture) =>
          hasStack &&
          !isSwappingRef.current &&
          Math.abs(gesture.dx) > 8 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: Animated.event([null, { dx: dragX }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (_event, gesture) => {
          const shouldAdvance =
            Math.abs(gesture.dx) > SWIPE_DISTANCE ||
            Math.abs(gesture.vx) > SWIPE_VELOCITY;
          if (!shouldAdvance) {
            Animated.spring(dragX, {
              toValue: 0,
              tension: 90,
              friction: 12,
              useNativeDriver: true,
            }).start();
            return;
          }
          const direction = gesture.dx > 0 ? 1 : -1;
          const nextIndex =
            direction > 0
              ? (activeIndex - 1 + count) % count
              : (activeIndex + 1) % count;
          isSwappingRef.current = true;
          // 화면 밖으로 나가는 순간 끝내야 인덱스가 늦게 바뀌어 덱이 멈춘 듯 보이지 않는다
          Animated.timing(dragX, {
            toValue: direction * screenWidth,
            duration: SWIPE_OUT_DURATION,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }).start(({ finished }) => {
            if (!finished) {
              isSwappingRef.current = false;
              return;
            }
            // 새 카드를 다시 그리는 동안 덱이 멈춰 보이지 않도록, 렌더링을 기다리지 않고
            // 다음 카드 미리보기 뒤에서 뒤 레이어를 바로 펼친다.
            swapping.setValue(1);
            backdropEntry.setValue(0);
            Animated.timing(backdropEntry, {
              toValue: 1,
              duration: BACKDROP_SPREAD_DURATION,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }).start();
            setDeck({ index: nextIndex, dragX: new Animated.Value(0) });
          });
        },
        onPanResponderTerminate: () => {
          Animated.spring(dragX, {
            toValue: 0,
            tension: 90,
            friction: 12,
            useNativeDriver: true,
          }).start();
        },
      }),
    [activeIndex, backdropEntry, count, dragX, hasStack, screenWidth, swapping],
  );

  // 다시 그릴 때마다 새 애니메이션 노드를 만들면 네이티브 연결이 끊겼다 붙으며 값이 튈 수 있어,
  // dragX가 바뀔 때(넘길 때)만 새로 만든다.
  const animatedStyles = useMemo(() => {
    // 앞 카드를 끌수록 뒤 레이어가 똑바로 서면서 앞자리로 올라온다
    const dragTilt = dragX.interpolate({
      inputRange: [-FULL_PROGRESS_DISTANCE, 0, FULL_PROGRESS_DISTANCE],
      outputRange: [0, 1, 0],
      extrapolate: 'clamp',
    });
    // 넘긴 직후(swapping=1)에는 끌린 위치와 무관하게 backdropEntry만 따른다.
    // 새 dragX(0)로 다시 그려져도 값이 같아 펼치던 동작이 끊기지 않는다.
    const backdropTilt = Animated.multiply(
      Animated.add(dragTilt, swapping).interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      }),
      backdropEntry,
    );
    const previewTransform = toTiltStyle(dragTilt).transform;
    // 빈 뒤 카드가 앞으로 올라오는 동안 실제 다음 카드 내용을 겹쳐 보여준다.
    const nextOpacity = dragX.interpolate({
      inputRange: [-FULL_PROGRESS_DISTANCE, -96, -48, -12, 0],
      outputRange: [1, 0.72, 0.34, 0.04, 0],
      extrapolate: 'clamp',
    });
    const previousOpacity = dragX.interpolate({
      inputRange: [0, 12, 48, 96, FULL_PROGRESS_DISTANCE],
      outputRange: [0, 0.04, 0.34, 0.72, 1],
      extrapolate: 'clamp',
    });
    // 여행이 2개면 다음 카드와 이전 카드가 같아서, 어느 쪽으로 밀어도 올라온다
    const sideOpacity = dragX.interpolate({
      inputRange: [
        -FULL_PROGRESS_DISTANCE,
        -96,
        -48,
        -12,
        0,
        12,
        48,
        96,
        FULL_PROGRESS_DISTANCE,
      ],
      outputRange: [1, 0.72, 0.34, 0.04, 0, 0.04, 0.34, 0.72, 1],
      extrapolate: 'clamp',
    });
    return {
      backdrop: toTiltStyle(backdropTilt),
      // 미리보기였던 카드가 앞 카드가 될 때 opacity가 확실히 1로 바뀌도록 값을 둔다
      front: {
        opacity: 1,
        transform: [
          { translateX: dragX },
          {
            rotate: dragX.interpolate({
              inputRange: [-screenWidth, 0, screenWidth],
              outputRange: ['-8deg', '0deg', '8deg'],
              extrapolate: 'clamp',
            }),
          },
        ],
      },
      next: { opacity: nextOpacity, transform: previewTransform },
      previous: { opacity: previousOpacity, transform: previewTransform },
      side: { opacity: sideOpacity, transform: previewTransform },
    };
  }, [backdropEntry, dragX, screenWidth, swapping]);

  if (!trip) return null;
  const frontTrip = trip;

  function handlePressInFrontCard() {
    onPressInTrip(frontTrip);
  }

  function handlePressFrontCard() {
    onPressTrip(frontTrip);
  }

  return (
    <>
      {/* 기울어진 뒤 레이어가 위아래로 삐져나오는 만큼 여백을 둔다 */}
      <View
        className="overflow-visible py-[14px]"
        {...panResponder.panHandlers}
      >
        <View style={styles.deck}>
          {hasStack ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.backdrop, animatedStyles.backdrop]}
            />
          ) : null}
          {visibleCards.map(({ index, role }) => {
            const item = trips[index];
            if (!item) return null;
            const isFront = role === 'front';
            // 역할이 바뀌어도 같은 트리를 유지해야 카드가 다시 마운트되지 않으므로
            // 미리보기 카드도 Pressable로 감싸고 누르기만 끈다.
            return (
              <Animated.View
                key={item.tripId}
                pointerEvents={isFront ? 'auto' : 'none'}
                accessibilityElementsHidden={!isFront}
                importantForAccessibility={
                  isFront ? 'auto' : 'no-hide-descendants'
                }
                style={[
                  styles.card,
                  isFront ? styles.front : styles.preview,
                  animatedStyles[role],
                ]}
              >
                <Pressable
                  accessible={isFront}
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
                  disabled={!isFront}
                  onPressIn={handlePressInFrontCard}
                  onPress={handlePressFrontCard}
                >
                  <TripFeaturedCard trip={item} patternIndex={index} />
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      </View>
      <View className="mt-[3px] flex-row items-center justify-center gap-6">
        {trips.map((item, index) => (
          <View
            key={item.tripId}
            className={`rounded-100 h-6 w-6 ${
              index === activeIndex ? 'bg-black' : 'bg-gray-4'
            }`}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  deck: {
    height: CARD_HEIGHT,
    overflow: 'visible',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: CARD_HEIGHT,
    borderRadius: RADIUS[24],
    backgroundColor: COLORS['sky-60'],
    boxShadow: SHADOW['inner-glow'],
    zIndex: 1,
  },
  card: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: CARD_HEIGHT,
  },
  front: {
    zIndex: 3,
  },
  preview: {
    zIndex: 2,
  },
});

type CardRole = 'front' | 'next' | 'previous' | 'side';

/**
 * 지금 그려야 하는 카드(앞, 다음, 이전)와 역할.
 * 여행이 2개면 다음과 이전이 같은 여행이라 한 장('side')만 둔다.
 * 순서가 바뀌면 네이티브 뷰가 옮겨지며 다시 그려질 수 있어, 원래 목록 순서로 고정하고
 * 겹치는 순서는 zIndex로 정한다.
 */
function getVisibleCards(
  count: number,
  activeIndex: number,
): { index: number; role: CardRole }[] {
  if (count === 0) return [];
  if (count === 1) return [{ index: activeIndex, role: 'front' }];
  const nextIndex = (activeIndex + 1) % count;
  const previousIndex = (activeIndex - 1 + count) % count;
  const cards: { index: number; role: CardRole }[] = [
    { index: activeIndex, role: 'front' },
  ];
  if (nextIndex === previousIndex) {
    cards.push({ index: nextIndex, role: 'side' });
  } else {
    cards.push(
      { index: nextIndex, role: 'next' },
      { index: previousIndex, role: 'previous' },
    );
  }
  return cards.sort((a, b) => a.index - b.index);
}

function toTiltStyle(tilt: Animated.AnimatedInterpolation<number>) {
  return {
    transform: [
      {
        translateX: tilt.interpolate({
          inputRange: [0, 1],
          outputRange: [0, BACKDROP_OFFSET_X],
        }),
      },
      {
        rotate: tilt.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', BACKDROP_ROTATION],
        }),
      },
    ],
  };
}
