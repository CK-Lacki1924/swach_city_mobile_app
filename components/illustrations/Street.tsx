// Vector artwork for the street scenes (Home hero E-02, intro E-01); the people are in ./Rig.
// Everything is drawn in a fixed 360 × 240 "stage" coordinate space; <Stage> scales it to the
// screen. Moving parts (arms, people, bags) are separate SVGs so they can be animated with
// React Native's Animated API on the native thread (SVG props themselves aren't animated).
import { ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export const STAGE_W = 360;
export const STAGE_H = 240;



/** Scales the 360-wide stage to `width` (anchored top-left); `cropTo` cuts the bottom off at that stage y */
export function Stage({ width, cropTo = STAGE_H, children, style }: { width: number; cropTo?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const scale = width / STAGE_W;
  return (
    <View style={[{ width, height: cropTo * scale, overflow: 'hidden' }, style]}>
      <View style={{ width: STAGE_W, height: STAGE_H, transformOrigin: '0 0', transform: [{ scale }] }}>{children}</View>
    </View>
  );
}

/** Sky, skyline, trees, footpath and road. The top-left corner is kept free for text. */
export function StreetBackdrop() {
  const windows: ReactNode[] = [];
  const addWindows = (x: number, y: number, cols: number, rows: number, key: string) => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        windows.push(<Rect key={`${key}${r}${c}`} x={x + c * 9} y={y + r * 12} width={5} height={7} rx={1} fill="#FFF7D6" opacity={0.85} />);
      }
    }
  };
  addWindows(239, 92, 3, 4, 'a');
  addWindows(292, 104, 4, 3, 'b');
  addWindows(166, 106, 2, 3, 'c');

  return (
    <Svg width={STAGE_W} height={STAGE_H} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}>
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#CDEBFF" />
          <Stop offset="1" stopColor="#F1FAF4" />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={STAGE_W} height={152} fill="url(#sky)" />
      {/* Sun and clouds */}
      <Circle cx={318} cy={36} r={17} fill="#FFD166" />
      <Circle cx={318} cy={36} r={24} fill="#FFD166" opacity={0.25} />
      <G fill="#FFFFFF" opacity={0.9}>
        <Ellipse cx={252} cy={38} rx={20} ry={8} />
        <Ellipse cx={266} cy={33} rx={13} ry={8} />
        <Ellipse cx={196} cy={60} rx={15} ry={6} />
      </G>
      {/* Far skyline */}
      <G fill="#CFE3D6">
        <Rect x={0} y={100} width={34} height={52} />
        <Rect x={30} y={86} width={30} height={66} />
        <Rect x={140} y={92} width={22} height={60} />
        <Rect x={196} y={80} width={28} height={72} />
        <Rect x={334} y={96} width={26} height={56} />
      </G>
      {/* Near buildings */}
      <Rect x={232} y={84} width={36} height={68} fill="#8FBFA0" />
      <Rect x={286} y={96} width={42} height={56} fill="#7FB394" />
      <Rect x={160} y={100} width={26} height={52} fill="#9CC9AC" />
      <Path d="M228 84 h44 l-6 -8 h-32 z" fill="#6FA585" />
      {windows}
      {/* Trees */}
      <Rect x={97} y={124} width={6} height={28} fill="#7A5230" />
      <Circle cx={100} cy={116} r={17} fill="#2E8B57" />
      <Circle cx={89} cy={124} r={11} fill="#3AA66A" />
      <Rect x={345} y={128} width={5} height={24} fill="#7A5230" />
      <Circle cx={347} cy={120} r={14} fill="#2E8B57" />
      {/* Footpath with tiles and kerb */}
      <Rect x={0} y={150} width={STAGE_W} height={22} fill="#D5D8DC" />
      {Array.from({ length: 13 }, (_, i) => (
        <Line key={`t${i}`} x1={i * 30} y1={150} x2={i * 30 - 6} y2={172} stroke="#C2C7CC" strokeWidth={1.5} />
      ))}
      <Rect x={0} y={170} width={STAGE_W} height={5} fill="#AAB7B8" />
      {Array.from({ length: 12 }, (_, i) => (
        <Rect key={`k${i}`} x={i * 32} y={170} width={16} height={5} fill="#F4D03F" opacity={0.8} />
      ))}
      {/* Road */}
      <Rect x={0} y={175} width={STAGE_W} height={65} fill="#4D5656" />
      {Array.from({ length: 9 }, (_, i) => (
        <Rect key={`d${i}`} x={i * 44 + 6} y={214} width={24} height={3} rx={1.5} fill="#F7F9F9" opacity={0.85} />
      ))}
    </Svg>
  );
}

/** Wet (green) and dry (blue) waste bins standing on the footpath */
export function Bins({ width = 64 }: { width?: number }) {
  return (
    <Svg width={width} height={(width * 46) / 64} viewBox="0 0 64 46">
      {[
        { x: 0, body: '#27AE60', lid: '#1E8449' },
        { x: 32, body: '#2E86C1', lid: '#21618C' },
      ].map((b) => (
        <G key={b.x} transform={`translate(${b.x} 0)`}>
          <Rect x={11} y={0} width={10} height={4} rx={2} fill={b.lid} />
          <Rect x={1} y={3} width={30} height={6} rx={2} fill={b.lid} />
          <Path d="M3 9 L29 9 L26.5 46 L5.5 46 Z" fill={b.body} />
          <Path d="M11 14 L12 40 M16 14 L16 40 M21 14 L20 40" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.5} />
        </G>
      ))}
    </Svg>
  );
}

/** A tied black garbage bag (20 × 22) */
export function GarbageBag({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={(size * 22) / 20} viewBox="0 0 20 22">
      <Path d="M8 0.5 L12 0.5 L11 4.5 L9 4.5 Z" fill="#1E272E" />
      <Path d="M10 4 C3 5 0 12 2 18 C3 21.5 17 21.5 18 18 C20 12 17 5 10 4 Z" fill="#2D3436" />
      <Path d="M6 9 C5 11 5 14 6 16" stroke="#636E72" strokeWidth={1.4} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export type LitterKind = 'paper' | 'bottle' | 'peel' | 'leaf' | 'cup' | 'bag';

/** Small pieces of litter (24 × 24) */
export function Litter({ kind, size = 24 }: { kind: LitterKind; size?: number }) {
  if (kind === 'bag') return <GarbageBag size={size * 0.85} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {kind === 'paper' && (
        <G>
          <Path d="M5 9 L11 4 L19 7 L20 15 L14 20 L6 17 Z" fill="#ECF0F1" stroke="#BDC3C7" strokeWidth={1} />
          <Path d="M9 9 L14 12 L11 16 M14 12 L18 10" stroke="#BDC3C7" strokeWidth={1} fill="none" />
        </G>
      )}
      {kind === 'bottle' && (
        <G transform="rotate(-60 12 12)">
          <Rect x={8} y={7} width={8} height={15} rx={3} fill="#5DADE2" opacity={0.85} />
          <Rect x={10} y={3} width={4} height={5} fill="#5DADE2" opacity={0.85} />
          <Rect x={9.5} y={1.5} width={5} height={2.5} rx={1} fill="#1F618D" />
          <Rect x={8} y={12} width={8} height={4} fill="#E74C3C" />
        </G>
      )}
      {kind === 'peel' && (
        <G>
          <Path d="M12 6 C10 10 6 13 3 14 C6 15 10 13 12 11 C13 14 15 18 19 19 C17 16 15 12 14 9 C17 9 20 8 22 6 C18 5 14 6 12 6 Z" fill="#F4D03F" stroke="#B7950B" strokeWidth={0.8} />
          <Circle cx={12.5} cy={6} r={1.3} fill="#6E5B14" />
        </G>
      )}
      {kind === 'leaf' && (
        <G transform="rotate(25 12 12)">
          <Path d="M12 3 C18 7 18 16 12 21 C6 16 6 7 12 3 Z" fill="#A0522D" />
          <Path d="M12 4 L12 20" stroke="#6E3B1F" strokeWidth={0.9} />
        </G>
      )}
      {kind === 'cup' && (
        <G transform="rotate(75 12 12)">
          <Path d="M6 5 L18 5 L16 21 L8 21 Z" fill="#FDFEFE" stroke="#AAB7B8" strokeWidth={1} />
          <Rect x={7} y={10} width={10} height={3} fill="#E67E22" />
        </G>
      )}
    </Svg>
  );
}

/** Four-pointed sparkle */
export function Sparkle({ size = 18, color = '#F4D03F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill={color} />
    </Svg>
  );
}
