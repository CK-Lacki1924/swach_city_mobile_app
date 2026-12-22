// Swach City logo, drawn as a vector: a green ring around a small city skyline standing on a
// leaf swoosh, with "Swach City" in two greens underneath. Built from the direction in the
// design-reference concept sheet (not traced from it).
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Fonts } from '../../theme';

export const BRAND = {
  emerald: '#0E7A3C',
  green: '#1FA055',
  lime: '#6CC328',
  teal: '#2E9C8C',
};

export const BUILDINGS: [number, number, number, number][] = [
  // x, top, width, height (base at y = 108)
  [56, 82, 15, 26],
  [70, 62, 16, 46],
  [87, 40, 20, 68],
  [108, 54, 16, 54],
  [125, 70, 17, 38],
  [143, 84, 13, 24],
];

/** The emblem alone, 200 × 150 */
export function SwachEmblem({ size = 200 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.75} viewBox="0 0 200 150">
      <Defs>
        <LinearGradient id="ring" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor={BRAND.emerald} />
          <Stop offset="1" stopColor={BRAND.lime} />
        </LinearGradient>
        <LinearGradient id="tower" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#36B07A" />
          <Stop offset="1" stopColor={BRAND.teal} />
        </LinearGradient>
        <LinearGradient id="leaf" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#3DAE3A" />
          <Stop offset="1" stopColor="#9BDB3C" />
        </LinearGradient>
        <LinearGradient id="leaf2" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor={BRAND.green} />
          <Stop offset="1" stopColor="#7ED13A" />
        </LinearGradient>
      </Defs>
      {/* ring, open at the lower right where the leaf sweeps out */}
      <Path d="M44 126 A70 70 0 1 1 172 92" stroke="url(#ring)" strokeWidth={9} strokeLinecap="round" fill="none" />
      {BUILDINGS.map(([x, y, w, h], i) => (
        <G key={i}>
          <Rect x={x} y={y} width={w} height={h} rx={1.5} fill="url(#tower)" />
          <Rect x={x + 1.5} y={y + 2} width={2.2} height={h - 4} fill="#FFFFFF" opacity={0.25} />
          {Array.from({ length: Math.floor((h - 8) / 9) }, (_, r) =>
            [0, 1].map((c) => (
              <Rect
                key={`${r}-${c}`}
                x={x + 4 + c * (w - 11) * 0.9}
                y={y + 5 + r * 9}
                width={3.4}
                height={4}
                rx={0.6}
                fill="#E8FFF3"
                opacity={0.85}
              />
            )),
          )}
        </G>
      ))}
      {/* leaf swoosh the city stands on */}
      <Path d="M22 128 C58 100 118 96 178 100 C142 124 82 140 22 128 Z" fill="url(#leaf)" />
      <Path d="M36 126 C80 112 128 106 168 102" stroke="#FFFFFF" strokeWidth={2} opacity={0.55} fill="none" strokeLinecap="round" />
      <Path d="M146 100 C146 78 162 64 188 58 C186 82 172 98 146 100 Z" fill="url(#leaf2)" />
      <Path d="M150 98 C158 86 168 74 182 64" stroke="#FFFFFF" strokeWidth={1.6} opacity={0.6} fill="none" />
    </Svg>
  );
}

/** Emblem with the two-tone name under it; `size` is the overall width */
export function SwachLogo({ size = 240 }: { size?: number }) {
  const fs = size * 0.25;
  return (
    <View style={{ width: size, alignItems: 'center' }} accessible accessibilityRole="image" accessibilityLabel="Swach City">
      <SwachEmblem size={size * 0.78} />
      <Text
        style={[
          styles.word,
          {
            fontSize: fs,
            lineHeight: fs * 1.08,
            color: BRAND.emerald,
            marginTop: -fs * 0.18,
          },
        ]}
      >
        Swach
      </Text>
      <Text
        style={[
          styles.word,
          {
            fontSize: fs * 0.95,
            lineHeight: fs * 1.04,
            color: BRAND.lime,
            marginTop: -fs * 0.3,
          },
        ]}
      >
        City
      </Text>
    </View>
  );
}

/** Rounded white "app-icon" panel holding the logo */
export function LogoPanel({ size }: { size: number }) {
  const r = size * 0.2;
  // Soft drop shadow drawn here rather than with Android elevation, which would lift the panel
  // above anything layered on it (the launch page puts dirt on top)
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size + 40} height={size + 40} style={[styles.abs, { left: -20, top: -8 }]}>
        {[18, 12, 7, 3].map((g, i) => (
          <Rect
            key={g}
            x={20 - g}
            y={14 - g / 2}
            width={size + 2 * g}
            height={size + g}
            rx={r + g}
            fill="#0B4D26"
            opacity={0.045 + i * 0.012}
          />
        ))}
      </Svg>
      <View style={[styles.panel, { width: size, height: size, borderRadius: r }]}>
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="panelShine" cx="35%" cy="25%" r="85%">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="0.7" stopColor="#F4FBF6" />
              <Stop offset="1" stopColor="#DDEFE3" />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={size} height={size} rx={r} fill="url(#panelShine)" />
          <Rect
            x={3}
            y={3}
            width={size - 6}
            height={size - 6}
            rx={size * 0.19}
            fill="none"
            stroke="#B9E58F"
            strokeWidth={3}
            opacity={0.9}
          />
          <Circle cx={size * 0.2} cy={size * 0.14} r={size * 0.05} fill="#FFFFFF" opacity={0.9} />
        </Svg>
        <SwachLogo size={size * 0.84} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  word: {
    fontFamily: Fonts.brand,
    textAlign: 'center',
    includeFontPadding: false,
  },
  abs: { position: 'absolute' },
  panel: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
});
