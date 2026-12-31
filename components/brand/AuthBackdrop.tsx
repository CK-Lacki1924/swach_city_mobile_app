import { useState } from 'react';
import { Animated, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useReduceMotion, useSwing } from '../illustrations/motion';

// Background of the sign-in screens: deep green gradient with soft lights in the logo's colours
// (lime leaf, saffron pin, sky blue), a faint jaali dot pattern, a city skyline with the
// Vidhana Soudha dome along the bottom and a few leaves drifting slowly. All vector, no photos.
export const AUTH_BG = '#0E3B22';

const LEAVES = [
  { fx: 0.12, fy: 0.16, size: 34, rot: -25, period: 7000, delay: 0 },
  { fx: 0.86, fy: 0.1, size: 26, rot: 40, period: 8200, delay: 600 },
  { fx: 0.92, fy: 0.46, size: 30, rot: -60, period: 7600, delay: 1200 },
  { fx: 0.06, fy: 0.62, size: 22, rot: 15, period: 9000, delay: 300 },
  { fx: 0.78, fy: 0.74, size: 20, rot: 80, period: 6800, delay: 900 },
];

export default function AuthBackdrop() {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size || size.w !== width || size.h !== height) setSize({ w: width, h: height });
  };
  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
      {size && <Scene W={size.w} H={size.h} />}
    </View>
  );
}

function Scene({ W, H }: { W: number; H: number }) {
  const still = useReduceMotion();
  const glowA = useSwing(9000, { paused: still });
  const glowB = useSwing(11000, { delay: 1500, paused: still });
  return (
    <>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="authBg" x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor="#0B2E1A" />
            <Stop offset="0.45" stopColor="#14532F" />
            <Stop offset="1" stopColor="#1E7A43" />
          </LinearGradient>
          <LinearGradient id="city" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.13} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.03} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={H} fill="url(#authBg)" />
        <Jaali W={W} H={H} />
        <Skyline W={W} H={H} />
      </Svg>

      {/* soft lights that breathe slowly */}
      <Glow color="#9BDB3C" size={W * 1.1} left={W * 0.35} top={-W * 0.45} value={glowA} strength={0.42} />
      <Glow color="#F59E0B" size={W * 0.9} left={-W * 0.55} top={H * 0.3} value={glowB} strength={0.32} />
      <Glow color="#38BDF8" size={W * 0.8} left={W * 0.5} top={H * 0.72} value={glowA} strength={0.22} />

      {LEAVES.map((l, i) => (
        <Leaf key={i} {...l} W={W} H={H} still={still} />
      ))}
    </>
  );
}

/** A radial light; `value` (0 → 1 → 0) makes it swell and fade a little */
function Glow({ color, size, left, top, value, strength = 0.3 }: {
  color: string;
  size: number;
  left: number;
  top: number;
  value: Animated.Value;
  strength?: number;
}) {
  const id = `glow${color.slice(1)}`;
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left,
        top,
        width: size,
        height: size,
        opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }),
        transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] }) }],
      }}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={strength} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Faint dot lattice, strongest near the top (like a stone jaali screen) */
function Jaali({ W, H }: { W: number; H: number }) {
  const gap = 22;
  const end = H * 0.62;
  const dots = [];
  for (let row = 1; row * gap < end; row++) {
    const y = row * gap;
    const opacity = 0.12 * (1 - y / end); // fades out towards the middle of the screen
    for (let x = row % 2 ? gap / 2 : gap; x < W; x += gap) dots.push(<Circle key={`${x}-${y}`} cx={x} cy={y} r={1.1} opacity={opacity} />);
  }
  return <G fill="#FFFFFF">{dots}</G>;
}

/** City skyline along the bottom, with a domed civic building in the middle */
function Skyline({ W, H }: { W: number; H: number }) {
  const base = H;
  const s = W / 360; // drawn for a 360-wide screen
  const y = (v: number) => base - v * s;
  const x = (v: number) => v * s;
  // towers: [left, width, height]
  const towers: [number, number, number][] = [
    [0, 26, 70], [22, 30, 110], [50, 22, 84], [70, 34, 140], [102, 20, 96],
    [250, 22, 100], [270, 34, 150], [302, 24, 90], [324, 36, 124],
  ];
  return (
    <G fill="url(#city)">
      {towers.map(([l, w, h], i) => (
        <Rect key={i} x={x(l)} y={y(h)} width={x(w)} height={h * s} rx={2 * s} />
      ))}
      {/* civic building: wings, columns block, drum and dome with a flag */}
      <Rect x={x(118)} y={y(70)} width={x(124)} height={70 * s} />
      <Rect x={x(140)} y={y(92)} width={x(80)} height={22 * s} />
      <Rect x={x(160)} y={y(112)} width={x(40)} height={20 * s} />
      <Path d={`M${x(158)} ${y(112)} Q${x(180)} ${y(150)} ${x(202)} ${y(112)} Z`} />
      <Rect x={x(179)} y={y(172)} width={x(2)} height={22 * s} />
      <Path d={`M${x(181)} ${y(172)} L${x(194)} ${y(167)} L${x(181)} ${y(162)} Z`} />
    </G>
  );
}

function Leaf({ fx, fy, size, rot, period, delay, W, H, still }: {
  fx: number;
  fy: number;
  size: number;
  rot: number;
  period: number;
  delay: number;
  W: number;
  H: number;
  still: boolean;
}) {
  const sway = useSwing(period, { delay, paused: still });
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: fx * W - size / 2,
        top: fy * H - size / 2,
        opacity: 0.22,
        transform: [
          { translateY: sway.interpolate({ inputRange: [0, 1], outputRange: [0, 14] }) },
          { translateX: sway.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }) },
          { rotate: sway.interpolate({ inputRange: [0, 1], outputRange: [`${rot}deg`, `${rot + 18}deg`] }) },
        ],
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Path d="M4 36 C4 16 16 4 36 4 C36 24 24 36 4 36 Z" fill="#B8F07A" />
        <Path d="M6 34 C14 26 22 18 33 7" stroke="#0E3B22" strokeWidth={1.6} fill="none" opacity={0.5} />
      </Svg>
    </Animated.View>
  );
}
