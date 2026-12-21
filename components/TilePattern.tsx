import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

// Soft background designs for the Home tiles: a light tint wash plus a faint motif in a corner.
// Purely decorative (pointerEvents none, hidden from screen readers). Put it first inside a tile
// that has overflow: 'hidden'.

export type TileVariant = 'reports' | 'pending' | 'resolved' | 'rate' | 'summary' | 'map' | 'list' | 'teams' | 'alert';

const MOTIF = 120; // motif box, drawn at a corner of the tile

function Motif({ variant, color }: { variant: TileVariant; color: string }) {
  switch (variant) {
    case 'reports': // stacked report sheets
      return (
        <G opacity={0.14} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round">
          <Rect x={46} y={22} width={58} height={74} rx={8} transform="rotate(12 75 59)" />
          <Rect x={38} y={30} width={58} height={74} rx={8} fill={color} fillOpacity={0.25} />
          <Path d="M50 50h34M50 62h34M50 74h22" />
        </G>
      );
    case 'pending': // clock with ticks
      return (
        <G opacity={0.16} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round">
          <Circle cx={78} cy={70} r={40} fill={color} fillOpacity={0.2} />
          <Path d="M78 46v24l16 10" strokeWidth={4} />
          {[0, 90, 180, 270].map((a) => (
            <Path key={a} d="M78 34v6" transform={`rotate(${a} 78 70)`} />
          ))}
        </G>
      );
    case 'resolved': // leaves
      return (
        <G opacity={0.18} fill={color}>
          <Path d="M60 110 C55 70 75 40 112 30 C116 66 98 98 60 110Z" />
          <Path d="M36 112 C30 90 40 70 66 62 C70 86 60 104 36 112Z" opacity={0.7} />
          <Path d="M60 110 C76 80 92 58 110 34" stroke="#FFFFFF" strokeWidth={2} fill="none" />
        </G>
      );
    case 'rate': // rising bars and trend line
      return (
        <G opacity={0.16}>
          {[0, 1, 2, 3].map((i) => (
            <Rect key={i} x={30 + i * 22} y={96 - (i + 1) * 16} width={14} height={(i + 1) * 16 + 24} rx={4} fill={color} />
          ))}
          <Path d="M24 84 L50 66 L70 72 L104 36" stroke={color} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M92 34h12v12" stroke={color} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      );
    case 'summary': // city skyline
      return (
        <G opacity={0.1} fill={color}>
          <Rect x={4} y={70} width={18} height={50} />
          <Rect x={26} y={50} width={22} height={70} />
          <Rect x={52} y={62} width={16} height={58} />
          <Rect x={72} y={36} width={22} height={84} />
          <Path d="M98 120V58l11-10 11 10v62z" />
        </G>
      );
    case 'map': // street grid with a pin
      return (
        <G opacity={0.14} fill="none" stroke={color} strokeWidth={3}>
          <Path d="M10 60h110M10 92h110M44 20v100M84 20v100" strokeDasharray="6 6" />
          <Path d="M84 30c-10 0-16 7-16 15 0 11 16 25 16 25s16-14 16-25c0-8-6-15-16-15z" fill={color} fillOpacity={0.35} />
        </G>
      );
    case 'list': // checklist lines
      return (
        <G opacity={0.14} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round">
          {[40, 62, 84].map((y) => (
            <G key={y}>
              <Circle cx={40} cy={y} r={6} fill={color} fillOpacity={0.4} />
              <Path d={`M54 ${y}h50`} />
            </G>
          ))}
        </G>
      );
    case 'alert': // camera catching the act: flash burst, camera, a dropped bag
      return (
        <G opacity={0.2}>
          <G stroke={color} strokeWidth={3} strokeLinecap="round">
            <Path d="M40 30l-8-10M58 24V10M76 30l8-10M28 46H14" />
          </G>
          <Rect x={30} y={44} width={68} height={48} rx={10} fill={color} fillOpacity={0.35} stroke={color} strokeWidth={3} />
          <Path d="M46 44l6-10h24l6 10" fill={color} fillOpacity={0.35} stroke={color} strokeWidth={3} strokeLinejoin="round" />
          <Circle cx={64} cy={68} r={15} fill="none" stroke={color} strokeWidth={4} />
          <Circle cx={64} cy={68} r={6} fill={color} />
          <Path d="M100 118c-4-12 2-22 10-22s14 10 10 22z" fill={color} fillOpacity={0.5} />
          <Path d="M106 96l4-6 4 6" stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'teams': // overlapping people circles
      return (
        <G opacity={0.14} fill={color}>
          <Circle cx={56} cy={56} r={12} />
          <Circle cx={88} cy={56} r={12} />
          <Path d="M32 108c0-18 11-30 24-30s24 12 24 30z" />
          <Path d="M64 108c0-18 11-30 24-30s24 12 24 30z" opacity={0.7} />
        </G>
      );
  }
}

// Thin caution-tape band along the bottom edge (used on the "Report a rule-breaker" card)
function CautionBand({ color }: { color: string }) {
  return (
    <Svg style={styles.band} width="100%" height={7} preserveAspectRatio="none" viewBox="0 0 400 7">
      {Array.from({ length: 34 }).map((_, i) => (
        <Path key={i} d={`M${i * 12} 7l7-7h6l-7 7z`} fill={color} opacity={0.32} />
      ))}
    </Svg>
  );
}

export default function TilePattern({
  variant,
  color,
  corner = 'bottomRight',
  band = false,
}: {
  variant: TileVariant;
  color: string;
  corner?: 'bottomRight' | 'topRight' | 'midRight';
  band?: boolean;
}) {
  const id = `tile-${variant}`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="1" stopColor={color} stopOpacity={0.1} />
          </LinearGradient>
        </Defs>
        <Rect width={100} height={100} fill={`url(#${id})`} />
      </Svg>
      <Svg width={MOTIF} height={MOTIF} viewBox="0 0 120 120" style={[styles.motif, styles[corner]]}>
        <Motif variant={variant} color={color} />
      </Svg>
      {band && <CautionBand color={color} />}
    </View>
  );
}

const styles = StyleSheet.create({
  motif: { position: 'absolute', right: -18 },
  bottomRight: { bottom: -22 },
  topRight: { top: -20 },
  midRight: { top: '50%', marginTop: -60, right: 30 },
  band: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
