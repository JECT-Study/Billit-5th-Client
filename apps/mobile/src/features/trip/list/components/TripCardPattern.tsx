import { View } from 'react-native';

import BloomSvg from '@/assets/images/trip/card-patterns/bloom.svg';
import ConstellationSvg from '@/assets/images/trip/card-patterns/constellation.svg';
import DriftSvg from '@/assets/images/trip/card-patterns/drift.svg';
import FacetSvg from '@/assets/images/trip/card-patterns/facet.svg';
import OrbitSvg from '@/assets/images/trip/card-patterns/orbit.svg';
import Pattern1Svg from '@/assets/images/trip/card-patterns/pattern-1.svg';
import Pattern2Svg from '@/assets/images/trip/card-patterns/pattern-2.svg';
import Pattern3Svg from '@/assets/images/trip/card-patterns/pattern-3.svg';
import RippleSvg from '@/assets/images/trip/card-patterns/ripple.svg';

const PATTERNS = [
  Pattern1Svg,
  Pattern2Svg,
  Pattern3Svg,
  OrbitSvg,
  DriftSvg,
  FacetSvg,
  BloomSvg,
  RippleSvg,
  ConstellationSvg,
];

const PATTERN_SIZE = 144;

type TripCardPatternProps = {
  index: number;
};

export function TripCardPattern({ index }: TripCardPatternProps) {
  const Pattern = PATTERNS[index % PATTERNS.length] ?? Pattern1Svg;

  return (
    <View pointerEvents="none" className="absolute bottom-0 right-0">
      <Pattern width={PATTERN_SIZE} height={PATTERN_SIZE} />
    </View>
  );
}
