import { useEffect, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BRAND, BUILDINGS } from './brand/SwachLogo';
import { Trash, TrashKind } from './illustrations/Neighbourhood';
import { useSwing } from './illustrations/motion';
import { Fonts, Spacing, BorderRadius } from '../theme';

// E-01 launch (about 6 s), built around the logo:
//  1. Litter lies scattered on a deep green screen; it is swept in a spiral into the centre.
//  2. It bursts into the white Swach City tile (spring).
//  3. The emblem builds itself: the ring draws, the buildings rise one by one, the leaf sweeps in.
//  4. "Swach" slides up, "City" pops in lime; a shine crosses the tile, ripples and sparkles.
//  5. The tagline rises in; the whole launch fades into the app.
export const LAUNCH_BG = '#1B6B3A'; // same as the native splash (app.json), so the hand-over is seamless
// About 6 s: the build is unhurried and the finished logo + tagline stay on screen for ~2 s
const TOTAL_MS = 6200;
const FADE_MS = 500;
const FINALE_AT = 2650; // shine, sparkles and tagline start
const SHINE_MS = 900;

const native = (value: Animated.Value, toValue: number, duration: number, easing = Easing.inOut(Easing.quad)) =>
  Animated.timing(value, { toValue, duration, easing, useNativeDriver: true });

// Litter around the screen: position (fractions of the screen) and spin
const LITTER: { fx: number; fy: number; kind: TrashKind; spin: number }[] = [
  { fx: 0.16, fy: 0.22, kind: 'bottle', spin: 300 },
  { fx: 0.82, fy: 0.18, kind: 'paper', spin: -260 },
  { fx: 0.9, fy: 0.5, kind: 'carryBag', spin: 280 },
  { fx: 0.74, fy: 0.8, kind: 'cup', spin: -320 },
  { fx: 0.3, fy: 0.84, kind: 'peel', spin: 240 },
  { fx: 0.08, fy: 0.58, kind: 'box', spin: -300 },
  { fx: 0.52, fy: 0.12, kind: 'bag', spin: 260 },
];
const SPARKLES = [
  { a: -120, r: 0.78, s: 22 },
  { a: -60, r: 0.84, s: 14 },
  { a: -10, r: 0.8, s: 18 },
  { a: 45, r: 0.86, s: 12 },
  { a: 150, r: 0.82, s: 16 },
  { a: 200, r: 0.8, s: 20 },
];

export default function IntroAnimation({ onDone }: { onDone: () => void }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size || size.w !== width || size.h !== height) setSize({ w: width, h: height });
  };
  return (
    <View style={styles.root} onLayout={onLayout} accessibilityViewIsModal>
      {size && <Scene w={size.w} h={size.h} onDone={onDone} />}
    </View>
  );
}

function Scene({ w: W, h: H, onDone }: { w: number; h: number; onDone: () => void }) {
  const { t } = useTranslation('common');
  const insets = useSafeAreaInsets();
  const [v] = useState(() => ({
    sweep: new Animated.Value(0), // litter spirals into the centre
    tile: new Animated.Value(0), // the white tile bursts out
    build: new Animated.Value(0), // emblem + name build (JS-driven: the ring's stroke is drawn)
    shine: new Animated.Value(0),
    tagline: new Animated.Value(0),
    out: new Animated.Value(0),
  }));

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(300),
      native(v.sweep, 1, 800, Easing.in(Easing.cubic)),
      Animated.spring(v.tile, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
    ]);
    // The build starts while the tile is still springing open
    const build = Animated.sequence([
      Animated.delay(1250),
      Animated.timing(v.build, { toValue: 1, duration: 1600, easing: Easing.linear, useNativeDriver: false }),
    ]);
    const finale = Animated.sequence([
      Animated.delay(FINALE_AT),
      Animated.parallel([native(v.shine, 1, SHINE_MS), native(v.tagline, 1, 650, Easing.out(Easing.cubic))]),
      Animated.delay(TOTAL_MS - FINALE_AT - SHINE_MS - FADE_MS),
      native(v.out, 1, FADE_MS),
    ]);
    anim.start();
    build.start();
    finale.start(({ finished }) => finished && onDone());
    return () => {
      anim.stop();
      build.stop();
      finale.stop();
    };
  }, [v, onDone]);

  const T = Math.min(W * 0.66, H * 0.36, 300); // tile size
  const cx = W / 2;
  const cy = H * 0.44;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: v.out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
      <Backdrop W={W} H={H} cy={cy} />

      {LITTER.map((p, i) => {
        const delay = i * 0.06;
        const s = v.sweep.interpolate({ inputRange: [0, delay, 1], outputRange: [0, 0, 1], extrapolate: 'clamp' });
        const size = Math.min(W, H) * 0.11;
        const x0 = p.fx * W - cx;
        const y0 = p.fy * H - cy;
        // Spiral in: the path bends sideways on the way to the centre
        return (
          <Animated.View
            key={i}
            style={[
              styles.abs,
              {
                left: cx - size / 2,
                top: cy - size / 2,
                opacity: s.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
                transform: [
                  { translateX: s.interpolate({ inputRange: [0, 0.5, 1], outputRange: [x0, x0 * 0.45 - y0 * 0.35, 0] }) },
                  { translateY: s.interpolate({ inputRange: [0, 0.5, 1], outputRange: [y0, y0 * 0.45 + x0 * 0.35, 0] }) },
                  { rotate: s.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
                  { scale: s.interpolate({ inputRange: [0, 1], outputRange: [1, 0.2] }) },
                ],
              },
            ]}
          >
            <Trash kind={p.kind} size={size} />
          </Animated.View>
        );
      })}

      {/* ripples rolling out from the tile */}
      {[0, 1].map((i) => (
        <Animated.View
          key={i}
          pointerEvents="none"
          style={[
            styles.abs,
            {
              left: cx - T * 0.6,
              top: cy - T * 0.6,
              width: T * 1.2,
              height: T * 1.2,
              borderRadius: T,
              borderWidth: 2,
              borderColor: '#B8F07A',
              opacity: v.shine.interpolate({ inputRange: [0, 0.1 + i * 0.25, 1], outputRange: [0, 0.8, 0], extrapolate: 'clamp' }),
              transform: [{ scale: v.shine.interpolate({ inputRange: [0, 1], outputRange: [0.9 + i * 0.1, 1.7 + i * 0.3] }) }],
            },
          ]}
        />
      ))}

      {/* the tile */}
      <Animated.View
        style={[
          styles.abs,
          {
            left: cx - T / 2,
            top: cy - T / 2,
            width: T,
            height: T,
            opacity: v.tile.interpolate({ inputRange: [0, 0.15], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ scale: v.tile }, { rotate: v.tile.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '0deg'] }) }],
          },
        ]}
      >
        <Tile size={T} />
        <View style={[styles.abs, styles.center, { left: 0, top: 0, width: T, height: T }]}>
          <BuildingLogo size={T * 0.84} build={v.build} />
        </View>
        <View
          pointerEvents="none"
          style={[styles.abs, { left: 0, top: 0, width: T, height: T, borderRadius: T * 0.22, overflow: 'hidden' }]}
        >
          <Animated.View
            style={[
              styles.abs,
              {
                left: 0,
                top: -T * 0.3,
                width: T * 0.2,
                height: T * 1.6,
                backgroundColor: '#FFFFFF',
                opacity: 0.6,
                transform: [
                  { translateX: v.shine.interpolate({ inputRange: [0, 0.7, 1], outputRange: [-T * 0.4, T * 1.25, T * 1.25] }) },
                  { rotate: '22deg' },
                ],
              },
            ]}
          />
        </View>
      </Animated.View>

      {SPARKLES.map((sp, i) => (
        <Sparkle
          key={i}
          cx={cx + Math.cos((sp.a * Math.PI) / 180) * sp.r * T}
          cy={cy + Math.sin((sp.a * Math.PI) / 180) * sp.r * T}
          size={sp.s}
          shine={v.shine}
          delay={i * 0.08}
        />
      ))}

      <Animated.View
        style={[
          styles.taglineWrap,
          {
            top: cy + T / 2 + H * 0.07,
            opacity: v.tagline,
            transform: [{ translateY: v.tagline.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
          },
        ]}
      >
        <Text style={styles.tagline}>{t('intro.tagline')}</Text>
        <View style={styles.rule} />
        <Text style={styles.motto}>{t('app.tagline')}</Text>
      </Animated.View>

      <Pressable
        testID="intro-skip"
        onPress={onDone}
        accessibilityRole="button"
        hitSlop={12}
        style={({ pressed }) => [styles.skip, { top: insets.top + Spacing.s3 }, pressed && styles.pressed]}
      >
        <Text style={styles.skipText}>{t('intro.skip')}</Text>
      </Pressable>
    </Animated.View>
  );
}

/** Deep green with a soft light behind the tile and a faint pattern of leaves */
function Backdrop({ W, H, cy }: { W: number; H: number; cy: number }) {
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="lbg" cx="50%" cy={`${(cy / H) * 100}%`} r="75%">
          <Stop offset="0" stopColor="#2E9A55" />
          <Stop offset="0.55" stopColor={LAUNCH_BG} />
          <Stop offset="1" stopColor="#0F4425" />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={W} height={H} fill="url(#lbg)" />
      {[
        [0.12, 0.1, 30],
        [0.88, 0.3, -20],
        [0.1, 0.72, 50],
        [0.86, 0.9, 10],
        [0.5, 0.95, -40],
      ].map(([x, y, r], i) => (
        <Path
          key={i}
          d="M0 0 C10 -18 30 -22 44 -20 C42 -6 26 8 0 0 Z"
          fill="#FFFFFF"
          opacity={0.05}
          transform={`translate(${x * W} ${y * H}) rotate(${r}) scale(${W / 260})`}
        />
      ))}
    </Svg>
  );
}

function Tile({ size }: { size: number }) {
  const r = size * 0.22;
  return (
    <Svg width={size + 40} height={size + 40} style={[styles.abs, { left: -20, top: -10 }]}>
      <Defs>
        <RadialGradient id="tileFill" cx="35%" cy="25%" r="85%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.75" stopColor="#F3FBF5" />
          <Stop offset="1" stopColor="#DCEFE2" />
        </RadialGradient>
      </Defs>
      {[20, 13, 7].map((g, i) => (
        <Rect
          key={g}
          x={20 - g}
          y={16 - g / 2}
          width={size + 2 * g}
          height={size + g}
          rx={r + g}
          fill="#062B15"
          opacity={0.08 + i * 0.04}
        />
      ))}
      <Rect x={20} y={10} width={size} height={size} rx={r} fill="url(#tileFill)" />
      <Rect x={23} y={13} width={size - 6} height={size - 6} rx={r - 3} fill="none" stroke="#B9E58F" strokeWidth={3} />
    </Svg>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const RING_LEN = 360; // a little over the ring arc's length

/** The logo, assembling itself as `build` goes 0 → 1 (JS-driven) */
function BuildingLogo({ size, build }: { size: number; build: Animated.Value }) {
  const E = size * 0.78; // emblem width
  const f = E / 200;
  const fs = size * 0.25;
  const win = (a: number, b: number) => build.interpolate({ inputRange: [a, b], outputRange: [0, 1], extrapolate: 'clamp' });
  const ring = win(0, 0.4);
  const leaf = win(0.3, 0.55);
  const sprig = win(0.5, 0.65);
  const swach = win(0.55, 0.8);
  const city = win(0.72, 0.95);
  return (
    <View style={{ width: size, alignItems: 'center' }} accessible accessibilityRole="image" accessibilityLabel="Swach City">
      <View style={{ width: E, height: E * 0.75 }}>
        <Svg width={E} height={E * 0.75} viewBox="0 0 200 150" style={styles.abs}>
          <Defs>
            <LinearGradient id="aRing" x1="0" y1="1" x2="1" y2="0">
              <Stop offset="0" stopColor={BRAND.emerald} />
              <Stop offset="1" stopColor={BRAND.lime} />
            </LinearGradient>
          </Defs>
          <AnimatedPath
            d="M44 126 A70 70 0 1 1 172 92"
            stroke="url(#aRing)"
            strokeWidth={9}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={[RING_LEN, RING_LEN]}
            strokeDashoffset={ring.interpolate({ inputRange: [0, 1], outputRange: [RING_LEN, 0] })}
          />
        </Svg>
        {BUILDINGS.map(([x, y, w, h], i) => {
          const rise = win(0.12 + i * 0.06, 0.32 + i * 0.06);
          return (
            <View key={i} style={[styles.abs, { left: x * f, top: y * f, width: w * f, height: h * f, overflow: 'hidden' }]}>
              <Animated.View style={{ transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [h * f, 0] }) }] }}>
                <Building w={w} h={h} f={f} />
              </Animated.View>
            </View>
          );
        })}
        <Animated.View
          style={[styles.abs, { left: 0, top: 0, opacity: leaf, transformOrigin: [22 * f, 128 * f, 0], transform: [{ scaleX: leaf }] }]}
        >
          <Svg width={E} height={E * 0.75} viewBox="0 0 200 150">
            <Defs>
              <LinearGradient id="aLeaf" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#3DAE3A" />
                <Stop offset="1" stopColor="#9BDB3C" />
              </LinearGradient>
            </Defs>
            <Path d="M22 128 C58 100 118 96 178 100 C142 124 82 140 22 128 Z" fill="url(#aLeaf)" />
            <Path d="M36 126 C80 112 128 106 168 102" stroke="#FFFFFF" strokeWidth={2} opacity={0.55} fill="none" strokeLinecap="round" />
          </Svg>
        </Animated.View>
        <Animated.View
          style={[
            styles.abs,
            {
              left: 0,
              top: 0,
              opacity: sprig,
              transformOrigin: [146 * f, 100 * f, 0],
              transform: [{ scale: sprig.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 1.25, 1] }) }],
            },
          ]}
        >
          <Svg width={E} height={E * 0.75} viewBox="0 0 200 150">
            <Defs>
              <LinearGradient id="aSprig" x1="0" y1="1" x2="1" y2="0">
                <Stop offset="0" stopColor={BRAND.green} />
                <Stop offset="1" stopColor="#7ED13A" />
              </LinearGradient>
            </Defs>
            <Path d="M146 100 C146 78 162 64 188 58 C186 82 172 98 146 100 Z" fill="url(#aSprig)" />
            <Path d="M150 98 C158 86 168 74 182 64" stroke="#FFFFFF" strokeWidth={1.6} opacity={0.6} fill="none" />
          </Svg>
        </Animated.View>
      </View>
      <Animated.Text
        style={[
          styles.word,
          {
            fontSize: fs,
            lineHeight: fs * 1.08,
            color: BRAND.emerald,
            marginTop: -fs * 0.18,
            opacity: swach,
            transform: [{ translateY: swach.interpolate({ inputRange: [0, 1], outputRange: [fs * 0.5, 0] }) }],
          },
        ]}
      >
        Swach
      </Animated.Text>
      <Animated.Text
        style={[
          styles.word,
          {
            fontSize: fs * 0.95,
            lineHeight: fs * 1.04,
            color: BRAND.lime,
            marginTop: -fs * 0.3,
            opacity: city,
            transform: [{ scale: city.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.3, 1.18, 1] }) }],
          },
        ]}
      >
        City
      </Animated.Text>
    </View>
  );
}

function Building({ w, h, f }: { w: number; h: number; f: number }) {
  const rows = Math.floor((h - 8) / 9);
  return (
    <Svg width={w * f} height={h * f} viewBox={`0 0 ${w} ${h}`}>
      <Defs>
        <LinearGradient id={`bld${w}${h}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#36B07A" />
          <Stop offset="1" stopColor={BRAND.teal} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={h} rx={1.5} fill={`url(#bld${w}${h})`} />
      <Rect x={1.5} y={2} width={2.2} height={h - 4} fill="#FFFFFF" opacity={0.25} />
      {Array.from({ length: rows }, (_, r) =>
        [0, 1].map((c) => (
          <Rect key={`${r}-${c}`} x={4 + c * (w - 11) * 0.9} y={5 + r * 9} width={3.4} height={4} rx={0.6} fill="#E8FFF3" opacity={0.85} />
        )),
      )}
    </Svg>
  );
}

function Sparkle({ cx, cy, size, shine, delay }: { cx: number; cy: number; size: number; shine: Animated.Value; delay: number }) {
  const twinkle = useSwing(800 + size * 25, { delay: FINALE_AT + delay * 1500 });
  const shown = shine.interpolate({ inputRange: [0, 0.2 + delay, 0.5 + delay], outputRange: [0, 0, 1], extrapolate: 'clamp' });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.abs,
        {
          left: cx - size / 2,
          top: cy - size / 2,
          opacity: Animated.multiply(shown, twinkle.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] })),
          transform: [{ scale: Animated.multiply(shown, twinkle.interpolate({ inputRange: [0, 1], outputRange: [1, 0.65] })) }],
        },
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 20 20">
        <Path d="M10 0 L11.8 8.2 L20 10 L11.8 11.8 L10 20 L8.2 11.8 L0 10 L8.2 8.2 Z" fill="#FFFFFF" />
        <Circle cx={10} cy={10} r={2} fill="#E9FFD0" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: LAUNCH_BG },
  abs: { position: 'absolute' },
  center: { alignItems: 'center', justifyContent: 'center' },
  word: { fontFamily: Fonts.brand, textAlign: 'center', includeFontPadding: false },
  taglineWrap: { position: 'absolute', left: Spacing.s6, right: Spacing.s6, alignItems: 'center' },
  tagline: { fontFamily: Fonts.displaySemiBold, fontSize: 20, lineHeight: 28, color: '#FFFFFF', textAlign: 'center' },
  rule: { width: 44, height: 3, borderRadius: 2, backgroundColor: '#9BDB3C', marginVertical: Spacing.s2 },
  motto: { fontFamily: Fonts.bodyMedium, fontSize: 14, color: '#CFEFD9', textAlign: 'center', letterSpacing: 0.5 },
  skip: {
    position: 'absolute',
    left: Spacing.s4,
    paddingHorizontal: Spacing.s4,
    paddingVertical: Spacing.s2,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  skipText: { fontFamily: Fonts.bodySemiBold, fontSize: 14, color: '#FFFFFF' },
  pressed: { opacity: 0.7 },
});
