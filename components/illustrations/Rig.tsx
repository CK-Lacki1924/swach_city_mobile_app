// Realistic line-drawn people (side view, natural ~7.5-head proportions) built as a jointed rig,
// so they can walk, sweep, reach and gesture. Each limb is its own small SVG inside an
// Animated.View that rotates about the joint; joints are driven by numbers (degrees) that may be
// Animated values, so walking, reaching and waving can be combined with Animated.add / multiply.
//
// Coordinates: a 70 × 150 box, figure facing right, body centred on x = 35, soles at y ≈ 147.
// Rotation: positive = clockwise on screen = a limb swings *backwards* for a right-facing figure.
import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

export const RIG_W = 70;
export const RIG_H = 150;
export const RIG_FEET = 147;
const SHOULDER = { x: 35, y: 35 };
const HIP = { x: 35, y: 79 };
const UPPER_ARM = 26; // shoulder → elbow
const FOREARM = 26; // elbow → grip point in the hand

const INK = '#2B2622';
const LINE = { stroke: INK, strokeWidth: 0.9, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

export type Num =
  | number
  | Animated.Value
  | Animated.AnimatedInterpolation<number>
  | Animated.AnimatedAddition
  | Animated.AnimatedMultiplication;

const deg = (v: Num | undefined) =>
  v === undefined
    ? '0deg'
    : typeof v === 'number'
      ? `${v}deg`
      : // All animated node kinds share interpolate(); the union's overloads just don't unify
        (v as Animated.Value).interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] });

export type Pose = {
  hipF?: Num;
  kneeF?: Num;
  hipB?: Num;
  kneeB?: Num;
  shF?: Num;
  elF?: Num;
  shB?: Num;
  elB?: Num;
  /** Rotation of whatever the front hand holds, relative to the forearm */
  itemF?: Num;
  /** Vertical body bob while walking */
  bob?: Num;
};

export type Look = {
  skin: string;
  hair: string;
  top: string;
  bottom: string;
  shoes: string;
  sleeves?: 'long' | 'short';
  vest?: boolean;
  cap?: boolean;
  bun?: boolean;
  moustache?: boolean;
  saree?: { color: string; border: string };
};

export const LOOKS = {
  worker: { skin: '#B57F55', hair: '#1E1A17', top: '#7B8A97', bottom: '#2F3B48', shoes: '#2A2A2A', sleeves: 'long', vest: true, cap: true, moustache: true },
  worker2: { skin: '#A06B45', hair: '#1E1A17', top: '#8D9AA5', bottom: '#38434F', shoes: '#2A2A2A', sleeves: 'long', vest: true, cap: true },
  man: { skin: '#C08A60', hair: '#231C17', top: '#9EC1DE', bottom: '#46505A', shoes: '#4A3628', sleeves: 'short', moustache: true },
  woman: { skin: '#B9845A', hair: '#1A1513', top: '#E6A23C', bottom: '#B9845A', shoes: '#7A4B2A', sleeves: 'short', bun: true, saree: { color: '#B8336A', border: '#E9C46A' } },
  child: { skin: '#C8935F', hair: '#231C17', top: '#F2C14E', bottom: '#2E5E8C', shoes: '#3B3B3B', sleeves: 'short' },
} satisfies Record<string, Look>;

export type HandItem = 'broomSweep' | 'broomUpright' | 'bag' | 'flag';
export type HandShape = 'open' | 'fist' | 'thumbUp';

/** Darker tone for the far-side limbs */
function shade(hex: string, f = 0.82) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.round(((n >> s) & 255) * f);
  return `#${((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0')}`;
}

/** A segment whose pivot (ox, oy) sits at (x, y) of its parent and rotates about it */
function Joint({ x, y, w, h, ox, oy = 0, rotate, opacity, draw, children }: { x: number; y: number; w: number; h: number; ox: number; oy?: number; rotate?: Num; opacity?: Num; draw: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Animated.View
      style={{ position: 'absolute', left: x - ox, top: y - oy, width: w, height: h, opacity: opacity ?? 1, transformOrigin: [ox, oy, 0], transform: [{ rotate: deg(rotate) }] }}
    >
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <G {...LINE}>{draw}</G>
      </Svg>
      {children}
    </Animated.View>
  );
}

function Leg({ look, far, hip, knee }: { look: Look; far: boolean; hip?: Num; knee?: Num }) {
  const cloth = far ? shade(look.bottom) : look.bottom;
  const shoe = far ? shade(look.shoes) : look.shoes;
  const skinLeg = !!look.saree; // under a saree only the feet show
  return (
    <Joint
      x={HIP.x}
      y={HIP.y}
      w={14}
      h={36}
      ox={7}
      rotate={hip}
      draw={
        <G>
          <Path d="M2.5 1 Q7 -1.5 11.5 1 L10.6 33 Q7 35.6 3.4 33 Z" fill={cloth} />
          {!skinLeg && <Path d="M7.5 9 L7.8 27" strokeOpacity={0.35} />}
        </G>
      }
    >
      <Joint
        x={7}
        y={32}
        w={22}
        h={38}
        ox={6}
        rotate={knee}
        draw={
          <G>
            <Path d="M2.2 0 L9.8 0 L9 30 L3 30 Z" fill={cloth} />
            {skinLeg ? (
              // Bare foot in a sandal
              <G>
                <Path d="M3 28.5 L9 28.5 L9.6 31.5 Q16 32 17 34.6 L17 35.6 L2.6 35.6 Z" fill={look.skin} />
                <Path d="M2.4 35.8 L17.4 35.8" stroke={shoe} strokeWidth={1.6} />
                <Path d="M6 30.5 L11 33.8" stroke={shoe} strokeWidth={1} />
              </G>
            ) : (
              <G>
                <Path d="M2.2 28.5 L9.6 28.5 L10.4 31 Q17.5 31.5 18.5 34.6 L18.5 36 L2 36 Z" fill={shoe} />
                <Path d="M2 34.2 L18.4 34.2" strokeOpacity={0.5} />
              </G>
            )}
          </G>
        }
      />
    </Joint>
  );
}

function Item({ item }: { item: HandItem }) {
  switch (item) {
    case 'broomSweep':
      // Long broom (jhadu) pointing away from the hand
      return (
        <G>
          <Line x1={15} y1={0} x2={15} y2={72} stroke="#7A5230" strokeWidth={2.2} />
          <Rect x={12.4} y={68} width={5.2} height={4.5} rx={1} fill="#A93226" />
          <Path d="M15 72 L5.5 97 L24.5 97 Z" fill="#CFA63A" />
          <Path d="M13 75 L9 96 M15 74 L15 96 M17 75 L21 96 M11 80 L7.5 95 M19 80 L22.5 95" strokeOpacity={0.6} />
        </G>
      );
    case 'broomUpright':
      return (
        <G>
          <Line x1={13} y1={0} x2={13} y2={90} stroke="#7A5230" strokeWidth={2.2} />
          <Rect x={10.4} y={86} width={5.2} height={4.5} rx={1} fill="#A93226" />
          <Path d="M13 90 L4.5 111 L21.5 111 Z" fill="#CFA63A" />
          <Path d="M11 93 L8 110 M13 92 L13 110 M15 93 L18 110" strokeOpacity={0.6} />
        </G>
      );
    case 'bag':
      return <BagShape />;
    case 'flag':
      // Stick along the forearm direction; with the arm raised, +y points up, so saffron is the last band
      return (
        <G>
          <Line x1={6} y1={0} x2={6} y2={60} stroke="#7A5230" strokeWidth={1.4} />
          <Rect x={6} y={38} width={24} height={6.6} fill="#138808" />
          <Rect x={6} y={44.6} width={24} height={6.6} fill="#FFFFFF" />
          <Rect x={6} y={51.2} width={24} height={6.6} fill="#FF9933" />
          <Circle cx={18} cy={47.9} r={2.3} fill="none" stroke="#000080" strokeWidth={0.7} />
        </G>
      );
  }
}

const ITEM_BOX: Record<HandItem, { w: number; h: number; ox: number; oy: number }> = {
  broomSweep: { w: 30, h: 98, ox: 15, oy: 6 },
  broomUpright: { w: 26, h: 112, ox: 13, oy: 50 },
  bag: { w: 22, h: 28, ox: 11, oy: 2 },
  flag: { w: 32, h: 62, ox: 6, oy: 4 },
};

/** Tied garbage bag, 22 × 28, hanging from its knot at (11, 2) */
export function BagShape() {
  return (
    <G>
      <Path d="M9 2 L13 2 L12.2 6 L9.8 6 Z" fill="#1E272E" />
      <Path d="M11 5.5 C4 6.5 1.5 14 3 21 C4 26.5 18 26.5 19 21 C20.5 14 18 6.5 11 5.5 Z" fill="#2D3436" />
      <Path d="M7 11 C6 14 6 18 7 21" stroke="#7F8C8D" strokeWidth={1} />
    </G>
  );
}

function Arm({ look, far, sh, el, hand = 'open', item, itemRotate, itemOpacity }: { look: Look; far: boolean; sh?: Num; el?: Num; hand?: HandShape; item?: HandItem; itemRotate?: Num; itemOpacity?: Num }) {
  const skin = far ? shade(look.skin) : look.skin;
  const sleeve = far ? shade(look.top) : look.top;
  const longSleeves = look.sleeves === 'long';
  const box = item ? ITEM_BOX[item] : null;
  return (
    <Joint
      x={SHOULDER.x}
      y={SHOULDER.y}
      w={12}
      h={30}
      ox={6}
      rotate={sh}
      draw={
        <G>
          <Path d="M2 2 L10 2 L9.2 27 L2.8 27 Z" fill={longSleeves ? sleeve : skin} />
          {!longSleeves && <Path d="M1 1 Q6 -2 11 1 L10.6 12 L1.4 12 Z" fill={sleeve} />}
        </G>
      }
    >
      <Joint
        x={6}
        y={UPPER_ARM}
        w={14}
        h={36}
        ox={6}
        rotate={el}
        draw={
          <G>
            <Path d="M2.6 0 L9.4 0 L8.8 21 L3.2 21 Z" fill={longSleeves ? sleeve : skin} />
            {longSleeves && <Path d="M3 19 L9 19" strokeOpacity={0.6} />}
            {hand === 'open' && (
              <G>
                <Path d="M2.8 20.5 L9.2 20.5 Q10.6 26 9.4 30 Q6 33 3.4 30 Q1.8 26 2.8 20.5 Z" fill={skin} />
                <Path d="M8.6 22 Q10.8 24.5 10.2 27" />
              </G>
            )}
            {hand === 'fist' && <Path d="M2.4 20.5 L9.6 20.5 L10 27 Q6 29.5 2.4 27 Z" fill={skin} />}
            {hand === 'thumbUp' && (
              <G>
                <Path d="M2.4 20.5 L9.6 20.5 L10 27 Q6 29.5 2.4 27 Z" fill={skin} />
                <Rect x={1.6} y={25.5} width={3.2} height={8} rx={1.6} fill={skin} />
              </G>
            )}
          </G>
        }
      >
        {item && box && (
          <Joint x={6} y={FOREARM} w={box.w} h={box.h} ox={box.ox} oy={box.oy} rotate={itemRotate} opacity={itemOpacity} draw={<Item item={item} />} />
        )}
      </Joint>
    </Joint>
  );
}

function Torso({ look }: { look: Look }) {
  return (
    <Svg width={RIG_W} height={RIG_H} viewBox={`0 0 ${RIG_W} ${RIG_H}`} style={{ position: 'absolute' }}>
      <G {...LINE}>
        <Path d="M33 24 L39 24 L39.6 32 L32.6 32 Z" fill={look.skin} />
        {/* Hips / trousers top */}
        {!look.saree && <Path d="M28.8 69 L41.6 69 L42.6 82 L28 82 Z" fill={look.bottom} />}
        <Path d="M30 31 C36 29 41 31 43 36 C44.5 44 43 54 41.5 62 L41.5 71 L29 71 L28.5 60 C27.5 50 27.2 40 30 31 Z" fill={look.top} />
        <Path d="M34 40 Q37 46 36 52 M31 58 Q35 60 40 58" strokeOpacity={0.35} />
        {!look.saree && <Path d="M28.8 70.5 L41.6 70.5" strokeWidth={1.4} />}
        {look.vest && (
          <G>
            <Path d="M30.5 34 C36 32.5 40.5 34 42.5 38 C43.6 45 42.6 54 41.2 61 L41 66 L29.2 66 L28.8 58 C28 49 28 41 30.5 34 Z" fill="#F57C1F" />
            <Path d="M29 49 L43.1 49 M28.9 56 L42.4 56" stroke="#E8EEF1" strokeWidth={2.4} />
            <Path d="M29 49 L43.1 49 M28.9 56 L42.4 56" strokeOpacity={0.4} strokeWidth={0.5} />
          </G>
        )}
      </G>
    </Svg>
  );
}

/** Saree skirt and pallu, drawn over the legs */
function Saree({ saree }: { saree: NonNullable<Look['saree']> }) {
  return (
    <Svg width={RIG_W} height={RIG_H} viewBox={`0 0 ${RIG_W} ${RIG_H}`} style={{ position: 'absolute' }}>
      <G {...LINE}>
        <Path d="M28.5 67 L42 67 Q46.5 102 48 142 L24.5 142 Q25 102 28.5 67 Z" fill={saree.color} />
        <Path d="M24.7 136 L47.7 136 L48 142 L24.5 142 Z" fill={saree.border} />
        <Path d="M38 74 L41 134 M35 75 L36.5 134 M32 76 L31 134" strokeOpacity={0.35} />
        <Path d="M30.5 31.5 C35 31 40 33 42.5 37 L41.8 60 C38 57 34 50 31.5 42 Z" fill={saree.color} />
        <Path d="M42.5 37 L41.8 60" stroke={saree.border} strokeWidth={1.6} />
      </G>
    </Svg>
  );
}

function Head({ look }: { look: Look }) {
  return (
    <Svg width={RIG_W} height={RIG_H} viewBox={`0 0 ${RIG_W} ${RIG_H}`} style={{ position: 'absolute' }}>
      <G {...LINE}>
        {look.bun && <Circle cx={27.4} cy={18.5} r={4.3} fill={look.hair} />}
        {/* Face in profile: forehead, nose, lips, chin */}
        <Path
          d="M36 7.5 C41.5 7.5 44.5 10.5 44.6 15 L46.3 19.2 L44.4 19.9 L44.6 22.2 C44.2 25.2 41.2 27.2 37.2 27.2 C31.2 27.2 27.6 23 27.6 17.2 C27.6 11.2 31 7.5 36 7.5 Z"
          fill={look.skin}
        />
        <Path d="M33.2 15.8 C31.6 15.8 31.6 19.9 33.4 19.9" />
        <Path d="M40.4 15.8 L42.3 15.6" strokeWidth={1.1} />
        <Path d="M39.6 13.7 L42.9 13.2" strokeWidth={0.8} />
        <Path d="M42.6 23.4 L44.3 23.2" />
        {look.moustache && <Path d="M42 21.5 Q43.6 20.9 44.7 21.5" stroke={look.hair} strokeWidth={1.3} />}
        {look.bun && <Circle cx={44.2} cy={12.6} r={0.7} fill="#C0392B" stroke="none" />}
        {look.cap ? (
          <Path d="M28 13.4 C28.4 7 34 5.2 38.5 5.6 C42.6 6 44.6 8.6 44.8 12.2 L50.2 13.4 L49.8 14.8 L28.2 14.8 Z" fill="#1B6B3A" />
        ) : look.bun ? (
          <Path d="M27.6 20 C26.4 11 31 6.2 37 6.4 C41.6 6.6 44.5 9.2 44.7 12.4 C41.6 10.6 38 10.8 35.6 12.6 C33.6 14.4 33.6 18 33.4 21 C31.4 22.4 29 21.8 27.6 20 Z" fill={look.hair} />
        ) : (
          <Path d="M27.8 18.5 C26.8 10.5 31.5 6.3 37.2 6.6 C41.6 6.9 44.4 9.4 44.6 12.6 C41.8 10.8 38.6 10.8 36.2 12.2 C34 13.6 33.6 16.6 33 18.6 C31.2 19.4 29.2 19.2 27.8 18.5 Z" fill={look.hair} />
        )}
      </G>
    </Svg>
  );
}

/**
 * A person drawn in line art, facing right (wrap in a mirrored View to face left).
 * `scale` sizes the 70 × 150 box; the item (if any) is held in the near-side (front) hand.
 */
export function HumanFigure({
  look,
  pose = {},
  scale = 1,
  handF,
  handB,
  itemF,
  itemOpacity,
}: {
  look: Look;
  pose?: Pose;
  scale?: number;
  handF?: HandShape;
  handB?: HandShape;
  itemF?: HandItem;
  itemOpacity?: Num;
}) {
  return (
    <View style={{ width: RIG_W * scale, height: RIG_H * scale }} pointerEvents="none">
      <Animated.View
        style={{ width: RIG_W, height: RIG_H, transformOrigin: [0, 0, 0], transform: [{ scale }, { translateY: (pose.bob ?? 0) as number }] }}
      >
        <Arm look={look} far sh={pose.shB} el={pose.elB} hand={handB} />
        <Leg look={look} far hip={pose.hipB} knee={pose.kneeB} />
        <Torso look={look} />
        <Leg look={look} far={false} hip={pose.hipF} knee={pose.kneeF} />
        {look.saree && <Saree saree={look.saree} />}
        <Head look={look} />
        <Arm look={look} far={false} sh={pose.shF} el={pose.elF} hand={handF} item={itemF} itemRotate={pose.itemF} itemOpacity={itemOpacity} />
      </Animated.View>
    </View>
  );
}

/** Where the front hand's grip point is (box coordinates, facing right) for given shoulder/elbow angles */
export function gripPoint(sh: number, el: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const ex = SHOULDER.x - UPPER_ARM * Math.sin(r(sh));
  const ey = SHOULDER.y + UPPER_ARM * Math.cos(r(sh));
  return { x: ex - FOREARM * Math.sin(r(sh + el)), y: ey + FOREARM * Math.cos(r(sh + el)) };
}

/** A value that runs 0 → 1 over `periodMs`, forever */
export function useCycle(periodMs: number) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: periodMs, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t, periodMs]);
  return t;
}

/** Joint angles for a walk cycle driven by `t` (0 → 1 = two steps), scaled by `amount` (0 = standing) */
export function walkPose(t: Animated.Value, amount: Num = 1, stride = 1): Required<Pick<Pose, 'hipF' | 'kneeF' | 'hipB' | 'kneeB' | 'shF' | 'elF' | 'shB' | 'elB' | 'bob'>> {
  const f = (vals: number[]) => {
    const v = t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: vals.map((x) => x * stride) });
    return typeof amount === 'number' ? (amount === 1 ? v : Animated.multiply(v, amount)) : Animated.multiply(v, amount);
  };
  return {
    hipF: f([-24, 0, 20, 2, -24]),
    kneeF: f([4, 2, 14, 48, 4]),
    hipB: f([20, 2, -24, 0, 20]),
    kneeB: f([14, 48, 4, 2, 14]),
    shF: f([16, 0, -16, 0, 16]),
    elF: f([-10, -16, -26, -16, -10]),
    shB: f([-16, 0, 16, 0, -16]),
    elB: f([-26, -16, -10, -16, -26]),
    bob: f([0, -1.6, 0, -1.6, 0]),
  };
}

export const add = (a: Num, b: Num): Num =>
  typeof a === 'number' && typeof b === 'number' ? a + b : Animated.add(a as Animated.Value, b as Animated.Value);
export const mul = (a: Num, b: Num): Num =>
  typeof a === 'number' && typeof b === 'number' ? a * b : Animated.multiply(a as Animated.Value, b as Animated.Value);
