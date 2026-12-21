import type { ComponentType, ReactElement } from 'react';
import { Animated, Image, StyleSheet, Text, TextStyle, View, ViewProps } from 'react-native';
import MaskedViewBase from '@react-native-masked-view/masked-view';
import Svg, { Circle, G } from 'react-native-svg';
import { Fonts } from '../theme';

// "Swach / City" in Baloo 2 ExtraBold with real photos of Bengaluru showing through the letters
// (credits: lib/photoCredits.ts). Dust covers the letters until `cleaned` goes 0 → 1; it is wiped
// away from the right, the way the worker sweeps.
const LINES: { text: string; photos: number[] }[] = [
  {
    text: 'Swach',
    photos: [require('../assets/photos/cubbon-park.jpg'), require('../assets/photos/lalbagh-glasshouse.jpg'), require('../assets/photos/cubbon-bandstand.jpg')],
  },
  {
    text: 'City',
    photos: [require('../assets/photos/metro-station.jpg'), require('../assets/photos/bengaluru-mysuru-road.jpg'), require('../assets/photos/namma-metro.jpg')],
  },
];

// The package's class typings don't fit React 19's JSX types
const MaskedView = MaskedViewBase as unknown as ComponentType<ViewProps & { maskElement: ReactElement; androidRenderingMode?: 'software' | 'hardware' }>;

// Offsets for the white outline (drawn as 8 copies of the word)
const RIM = [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]];

export const photoWordSize = (fontSize: number) => {
  const lineHeight = Math.round(fontSize * 1.08);
  return { width: Math.round(fontSize * 3.3), height: lineHeight * LINES.length, lineHeight };
};

function Lines({ fontSize, style }: { fontSize: number; style?: TextStyle }) {
  const { lineHeight } = photoWordSize(fontSize);
  return (
    <>
      {LINES.map((line) => (
        <Text key={line.text} numberOfLines={1} style={[styles.text, { fontSize, lineHeight, height: lineHeight }, style]}>
          {line.text}
        </Text>
      ))}
    </>
  );
}

export default function PhotoWord({ fontSize, cleaned }: { fontSize: number; cleaned?: Animated.AnimatedInterpolation<number> }) {
  const { width, height, lineHeight } = photoWordSize(fontSize);
  const depth = Math.max(4, Math.round(fontSize * 0.08));
  const rim = Math.max(2, fontSize * 0.035);
  const dustScale = cleaned ? cleaned.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: 'clamp' }) : 0;

  return (
    <View style={{ width, height }} accessible accessibilityRole="header" accessibilityLabel="Swach City">
      {/* Block-letter depth, then a white rim, then the photos cut out by the letters */}
      <View style={[StyleSheet.absoluteFill, { transform: [{ translateY: depth }] }]}>
        <Lines fontSize={fontSize} style={{ color: '#0E3D20' }} />
      </View>
      {RIM.map(([dx, dy], i) => (
        <View key={i} style={[StyleSheet.absoluteFill, { transform: [{ translateX: dx * rim }, { translateY: dy * rim }] }]}>
          <Lines fontSize={fontSize} style={styles.rim} />
        </View>
      ))}
      <MaskedView
        style={StyleSheet.absoluteFill}
        maskElement={
          <View style={styles.mask}>
            <Lines fontSize={fontSize} style={{ color: '#000000' }} />
          </View>
        }
      >
        {LINES.map((line) => (
          <View key={line.text} style={[styles.photoRow, { height: lineHeight }]}>
            {line.photos.map((photo, i) => (
              <Image key={i} source={photo} style={styles.photo} resizeMode="cover" />
            ))}
          </View>
        ))}
        {/* Light green wash keeps the letters reading as one word */}
        <View style={[StyleSheet.absoluteFill, styles.wash]} />
        {cleaned && (
          <Animated.View style={[StyleSheet.absoluteFill, styles.dust, { transformOrigin: 'left', transform: [{ scaleX: dustScale }] }]}>
            <Svg width={width} height={height}>
              <G fill="#5E4B32" opacity={0.55}>
                {Array.from({ length: 28 }, (_, i) => (
                  <Circle key={i} cx={((i * 53) % 100) * (width / 100)} cy={((i * 37) % 100) * (height / 100)} r={4 + ((i * 7) % 9)} />
                ))}
              </G>
            </Svg>
          </Animated.View>
        )}
      </MaskedView>
    </View>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: Fonts.brand,
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  rim: {
    color: '#FFFFFF',
  },
  mask: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  photoRow: {
    flexDirection: 'row',
  },
  photo: {
    flex: 1,
    height: '100%',
  },
  wash: {
    backgroundColor: 'rgba(27, 107, 58, 0.12)',
  },
  dust: {
    backgroundColor: '#8A7457',
  },
});
