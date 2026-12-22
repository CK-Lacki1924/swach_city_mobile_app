// Soft-shaded, front-facing (three-quarter view) cartoon people for the launch page and the Home
// hero, so the characters look the same everywhere: sanitation workers in green uniforms and
// citizens (young man, woman, child, elder).
//
// A figure is drawn in a 120 × 300 box, facing right, feet at y = TOON_FEET. Head, torso and the
// shoes-and-legs are SVG; each arm is two joints (shoulder, elbow) plus an optional item in the
// hand, each leg one joint at the hip, all animated on the native thread. Angles are degrees,
// 0 = hanging straight down, negative = swung forward (towards the way the figure faces).
import { ReactNode } from 'react';
import { Animated, StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Num } from './Rig';

export const TOON_W = 120;
export const TOON_H = 300;
export const TOON_FEET = 288;
export const TOON_CX = 62; // horizontal centre of the body

const SHOULDER_B = { x: 44, y: 98 };
const SHOULDER_F = { x: 82, y: 98 };
const HIP_B = { x: 52, y: 166 };
const HIP_F = { x: 72, y: 166 };
const UPPER = { w: 24, h: 60, ox: 12, oy: 8, elbowY: 52 };
const FORE = { w: 24, h: 60, ox: 12, oy: 6, handY: 46 };
const LEG = { w: 36, h: 132, ox: 18, oy: 6 };

export type ToonLook = {
  skin: string;
  skinShade: string;
  hair: 'short' | 'long' | 'kid' | 'elder' | 'ponytail';
  hairColor: string;
  cap?: boolean;
  moustache?: string;
  glasses?: boolean;
  bindi?: boolean;
  earrings?: boolean;
  top: 'uniform' | 'polo' | 'kurta' | 'tee' | 'shirt';
  topColor: string;
  topShade: string;
  sleeve: 'long' | 'short' | 'elbow';
  bottom: 'pants' | 'jeans' | 'shorts' | 'leggings';
  bottomColor: string;
  bottomShade: string;
  shoes: string;
  glove?: string;
  /** child: a bigger head for the body */
  headScale?: number;
};

const UNIFORM = {
  top: 'uniform',
  topColor: '#24A55B',
  topShade: '#167A40',
  sleeve: 'long',
  bottom: 'pants',
  bottomColor: '#1E8C4B',
  bottomShade: '#146637',
  shoes: '#2B2B2B',
  glove: '#F5C431',
  cap: true,
} as const;

export const TOON = {
  workerMan: {
    ...UNIFORM,
    skin: '#C68A5C',
    skinShade: '#A06A42',
    hair: 'short',
    hairColor: '#24180F',
    moustache: '#24180F',
  },
  workerWoman: {
    ...UNIFORM,
    skin: '#D39A69',
    skinShade: '#AE764A',
    hair: 'ponytail',
    hairColor: '#24180F',
    earrings: true,
  },
  youngMan: {
    skin: '#C98E60',
    skinShade: '#A46D44',
    hair: 'short',
    hairColor: '#1C130D',
    top: 'polo',
    topColor: '#2BAA5C',
    topShade: '#1C7F42',
    sleeve: 'short',
    bottom: 'jeans',
    bottomColor: '#3F70B8',
    bottomShade: '#2D5592',
    shoes: '#F2F2F2',
  },
  woman: {
    skin: '#D8A172',
    skinShade: '#B27A4C',
    hair: 'long',
    hairColor: '#1C130D',
    bindi: true,
    earrings: true,
    top: 'kurta',
    topColor: '#F28DB2',
    topShade: '#D8648D',
    sleeve: 'elbow',
    bottom: 'leggings',
    bottomColor: '#F7F0E6',
    bottomShade: '#E2D6C6',
    shoes: '#8A4B2B',
  },
  child: {
    skin: '#D29A69',
    skinShade: '#AD7548',
    hair: 'kid',
    hairColor: '#1C130D',
    headScale: 1.22,
    top: 'tee',
    topColor: '#F8C734',
    topShade: '#DDA514',
    sleeve: 'short',
    bottom: 'shorts',
    bottomColor: '#3B7BCB',
    bottomShade: '#2B5EA5',
    shoes: '#3FA6E2',
  },
  elder: {
    skin: '#C8925F',
    skinShade: '#A2703F',
    hair: 'elder',
    hairColor: '#EDEDED',
    glasses: true,
    moustache: '#EEEEEE',
    top: 'shirt',
    topColor: '#DDEBFA',
    topShade: '#B5CDEB',
    sleeve: 'long',
    bottom: 'pants',
    bottomColor: '#8B6B4B',
    bottomShade: '#6C5134',
    shoes: '#2B2B2B',
  },
} satisfies Record<string, ToonLook>;

export type ToonHand = 'fist' | 'open' | 'thumb';
export type ToonItem = 'cloth' | 'brush' | 'bag';

export type ToonPose = {
  shF?: Num;
  elF?: Num;
  shB?: Num;
  elB?: Num;
  hipF?: Num;
  hipB?: Num;
  bob?: Num;
  /** item angle relative to the front forearm */
  itemRot?: Num;
};

const deg = (v: Num | undefined) =>
  v === undefined
    ? '0deg'
    : typeof v === 'number'
      ? `${v}deg`
      : (v as Animated.Value).interpolate({
          inputRange: [-1440, 1440],
          outputRange: ['-1440deg', '1440deg'],
        });

function Joint({
  x,
  y,
  ox,
  oy,
  w,
  h,
  rot,
  children,
}: {
  x: number;
  y: number;
  ox: number;
  oy: number;
  w: number;
  h: number;
  rot?: Num;
  children: ReactNode;
}) {
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x - ox,
        top: y - oy,
        width: w,
        height: h,
        transformOrigin: [ox, oy, 0],
        transform: [{ rotate: deg(rot) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------------------------
// Parts

function Leg({ look, back }: { look: ToonLook; back?: boolean }) {
  const c = back ? look.bottomShade : look.bottomColor;
  const skin = back ? look.skinShade : look.skin;
  const shoe = look.shoes;
  return (
    <Svg width={LEG.w} height={LEG.h}>
      {look.bottom === 'shorts' ? (
        <G>
          <Rect x={9} y={44} width={16} height={66} rx={7} fill={skin} />
          <Rect x={6} y={0} width={24} height={50} rx={9} fill={c} />
          <Rect x={9} y={98} width={16} height={10} rx={3} fill="#FFFFFF" />
        </G>
      ) : (
        <G>
          <Rect x={6} y={0} width={23} height={112} rx={10} fill={c} />
          {look.bottom === 'jeans' && <Path d="M24 10 V104" stroke={back ? '#24477D' : '#5A88CC'} strokeWidth={1.4} />}
          {look.bottom === 'pants' && look.glove && <Rect x={6} y={72} width={23} height={6} fill="#C9F04A" opacity={back ? 0.7 : 1} />}
          {look.bottom === 'leggings' && <Rect x={7} y={98} width={21} height={10} rx={4} fill={skin} />}
        </G>
      )}
      <Path d="M3 116 Q3 106 13 106 L22 106 Q35 108 35 120 L35 124 L3 124 Z" fill={shoe} />
      <Rect x={3} y={121} width={32} height={4} rx={2} fill={shoe === '#F2F2F2' ? '#C9CFCC' : '#111'} opacity={0.6} />
    </Svg>
  );
}

function Hand({ shape, color, shade }: { shape: ToonHand; color: string; shade: string }) {
  const cx = FORE.ox;
  const cy = FORE.handY;
  if (shape === 'open') {
    return (
      <G>
        <Ellipse cx={cx} cy={cy + 3} rx={8} ry={10.5} fill={color} />
        <Ellipse cx={cx + 7} cy={cy - 2} rx={3.2} ry={6} fill={color} transform={`rotate(-30 ${cx + 7} ${cy - 2})`} />
        <Path
          d={`M${cx - 4} ${cy + 8} V${cy + 12} M${cx} ${cy + 9} V${cy + 13.5} M${cx + 4} ${cy + 8} V${cy + 12}`}
          stroke={shade}
          strokeWidth={1}
        />
      </G>
    );
  }
  return (
    <G>
      <Circle cx={cx} cy={cy} r={8.6} fill={color} />
      <Path d={`M${cx - 6} ${cy + 3} Q${cx} ${cy + 7} ${cx + 6} ${cy + 3}`} stroke={shade} strokeWidth={1} fill="none" />
      {shape === 'thumb' && <Rect x={cx + 2} y={cy + 4} width={6} height={13} rx={3} fill={color} />}
    </G>
  );
}

function UpperArm({ look, back }: { look: ToonLook; back?: boolean }) {
  const cloth = back ? look.topShade : look.topColor;
  const skin = back ? look.skinShade : look.skin;
  const sleeveLen = look.sleeve === 'short' ? 26 : 56;
  return (
    <Svg width={UPPER.w} height={UPPER.h}>
      <Rect x={3} y={0} width={18} height={58} rx={9} fill={skin} />
      <Rect x={1} y={0} width={22} height={sleeveLen} rx={10} fill={cloth} />
      {look.top === 'uniform' && <Rect x={1} y={30} width={22} height={6} fill="#C9F04A" opacity={back ? 0.7 : 1} />}
    </Svg>
  );
}

function Forearm({ look, back, hand }: { look: ToonLook; back?: boolean; hand: ToonHand }) {
  const cloth = back ? look.topShade : look.topColor;
  const skin = back ? look.skinShade : look.skin;
  const glove = look.glove ? (back ? '#D9A91C' : look.glove) : skin;
  return (
    <Svg width={FORE.w} height={FORE.h}>
      <Rect x={4} y={0} width={16} height={42} rx={8} fill={look.sleeve === 'long' ? cloth : skin} />
      {look.glove && <Rect x={3} y={30} width={18} height={14} rx={6} fill={glove} />}
      <Hand shape={hand} color={glove} shade={back ? '#00000033' : '#00000026'} />
    </Svg>
  );
}

const ITEM_BOX: Record<ToonItem, { w: number; h: number; ox: number; oy: number }> = {
  cloth: { w: 34, h: 40, ox: 12, oy: 6 },
  brush: { w: 34, h: 140, ox: 17, oy: 34 },
  bag: { w: 44, h: 54, ox: 22, oy: 4 },
};

function Item({ kind }: { kind: ToonItem }) {
  const b = ITEM_BOX[kind];
  if (kind === 'cloth') {
    return (
      <Svg width={b.w} height={b.h}>
        <Path d="M4 4 Q14 0 26 6 Q30 18 24 30 Q18 38 10 34 Q2 26 6 16 Z" fill="#3FA2E8" />
        <Path d="M10 8 Q16 16 12 28 M18 8 Q22 18 20 30" stroke="#2A7FC0" strokeWidth={1.4} fill="none" />
      </Svg>
    );
  }
  if (kind === 'brush') {
    return (
      <Svg width={b.w} height={b.h}>
        <Rect x={14.5} y={0} width={5} height={116} rx={2.5} fill="#2C8A4E" />
        <Rect x={15.5} y={2} width={1.6} height={110} fill="#FFFFFF" opacity={0.4} />
        <Rect x={4} y={112} width={26} height={9} rx={3} fill="#1F6E3C" />
        {Array.from({ length: 9 }, (_, i) => (
          <Rect key={i} x={5 + i * 2.8} y={120} width={1.8} height={16} rx={0.9} fill="#F3C33A" />
        ))}
      </Svg>
    );
  }
  return (
    <Svg width={b.w} height={b.h}>
      <Path d="M18 2 L26 2 L24 10 L20 10 Z" fill="#1A1E21" />
      <Path d="M22 8 C8 10 3 26 6 40 C8 52 36 52 38 40 C41 26 36 10 22 8 Z" fill="#2A3034" />
      <Path d="M14 18 C11 24 11 32 13 38" stroke="#7D878D" strokeWidth={2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

function Arm({
  look,
  back,
  at,
  sh,
  el,
  hand,
  item,
  itemRot,
  itemOpacity,
}: {
  look: ToonLook;
  back?: boolean;
  at: { x: number; y: number };
  sh?: Num;
  el?: Num;
  hand: ToonHand;
  item?: ToonItem;
  itemRot?: Num;
  itemOpacity?: Num;
}) {
  const ib = item ? ITEM_BOX[item] : null;
  const itemView = item && ib && (
    <Joint x={FORE.ox} y={FORE.handY} ox={ib.ox} oy={ib.oy} w={ib.w} h={ib.h} rot={itemRot}>
      <Animated.View style={{ opacity: (itemOpacity ?? 1) as number }}>
        <Item kind={item} />
      </Animated.View>
    </Joint>
  );
  return (
    <Joint x={at.x} y={at.y} ox={UPPER.ox} oy={UPPER.oy} w={UPPER.w} h={UPPER.h} rot={sh}>
      <UpperArm look={look} back={back} />
      <Joint x={UPPER.ox} y={UPPER.elbowY} ox={FORE.ox} oy={FORE.oy} w={FORE.w} h={FORE.h} rot={el}>
        {/* a brush handle passes behind the fingers; a bag or cloth hangs below the hand */}
        {item === 'brush' && itemView}
        <Forearm look={look} back={back} hand={hand} />
        {item !== 'brush' && itemView}
      </Joint>
    </Joint>
  );
}

function Torso({ look }: { look: ToonLook }) {
  const id = `top-${look.top}-${look.topColor.slice(1)}`;
  const kurta = look.top === 'kurta';
  const hem = kurta ? 236 : look.top === 'polo' || look.top === 'tee' ? 178 : 174;
  return (
    <Svg width={TOON_W} height={TOON_H} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={look.topShade} />
          <Stop offset="0.45" stopColor={look.topColor} />
          <Stop offset="1" stopColor={look.topColor} />
        </LinearGradient>
      </Defs>
      {kurta ? (
        <Path d={`M40 96 Q40 86 50 86 L78 86 Q88 86 88 96 L92 ${hem} L34 ${hem} Z`} fill={`url(#${id})`} />
      ) : (
        <Path d={`M38 98 Q38 86 50 86 L78 86 Q90 86 89 98 L87 ${hem} L40 ${hem} Z`} fill={`url(#${id})`} />
      )}
      {look.top === 'uniform' && (
        <G>
          <Path d="M54 86 L64 100 L74 86" stroke="#0F5C30" strokeWidth={3} fill="none" strokeLinejoin="round" />
          <Rect x={39} y={128} width={49} height={8} fill="#C9F04A" />
          <Rect x={39} y={131} width={49} height={2} fill="#FFFFFF" opacity={0.8} />
          <Rect x={70} y={106} width={12} height={10} rx={2} fill="#167A40" />
          <Circle cx={56} cy={112} r={5} fill="#FFFFFF" />
          <Path d="M53.5 114 Q55 108 59 109 Q58 113 53.5 114 Z" fill="#24A55B" />
          <Rect x={40} y={164} width={47} height={8} fill="#0F4F2A" />
          <Rect x={60} y={165} width={8} height={6} rx={1} fill="#C9C9C9" />
        </G>
      )}
      {look.top === 'polo' && (
        <G>
          <Path d="M52 86 L62 98 L58 104 L48 92 Z M76 86 L66 98 L70 104 L80 92 Z" fill="#E9F6EE" />
          <Path d="M64 98 V122" stroke="#1C7F42" strokeWidth={1.6} />
          <Circle cx={64} cy={108} r={1.4} fill="#E9F6EE" />
          <Circle cx={64} cy={116} r={1.4} fill="#E9F6EE" />
        </G>
      )}
      {look.top === 'tee' && (
        <G>
          <Path d="M54 86 Q64 96 74 86" stroke="#DDA514" strokeWidth={3} fill="none" />
          <Path d="M58 128 Q60 118 70 118 Q68 128 58 128 Z" fill="#2BAA5C" />
        </G>
      )}
      {look.top === 'shirt' && (
        <G>
          <Path d="M52 86 L62 100 L56 104 L48 90 Z M76 86 L66 100 L72 104 L80 90 Z" fill="#FFFFFF" />
          <Path d="M64 100 V170" stroke="#A9C2E2" strokeWidth={1.4} />
          {[112, 126, 140, 154].map((y) => (
            <Circle key={y} cx={64} cy={y} r={1.3} fill="#8FA9CC" />
          ))}
          <Rect x={40} y={166} width={47} height={8} fill="#5A3D25" />
          <Rect x={60} y={167} width={8} height={6} rx={1} fill="#C9A44A" />
        </G>
      )}
      {kurta && (
        <G>
          <Path d="M54 86 Q64 102 74 86" stroke="#F7D46A" strokeWidth={3} fill="none" />
          <Path d="M64 100 V124" stroke="#F7D46A" strokeWidth={2} strokeDasharray="2 3" />
          <Path d={`M40 ${hem - 8} H90`} stroke="#F7D46A" strokeWidth={3} />
          {/* dupatta draped over the far shoulder */}
          <Path d="M42 88 Q64 128 92 150 L92 164 Q60 140 38 100 Z" fill="#FBE3EC" opacity={0.92} />
        </G>
      )}
    </Svg>
  );
}

function Head({ look }: { look: ToonLook }) {
  const id = `face-${look.skin.slice(1)}`;
  const eye = (cx: number, r: number) => (
    <G>
      <Ellipse cx={cx} cy={46} rx={r} ry={r * 1.22} fill="#FFFFFF" />
      <Circle cx={cx + r * 0.22} cy={47} r={r * 0.68} fill="#3A2416" />
      <Circle cx={cx + r * 0.22} cy={47} r={r * 0.32} fill="#120A05" />
      <Circle cx={cx + r * 0.45} cy={44.5} r={r * 0.26} fill="#FFFFFF" />
    </G>
  );
  const browColor = look.hair === 'elder' ? '#BDBDBD' : look.hairColor;
  return (
    <Svg width={TOON_W} height={TOON_H} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <RadialGradient id={id} cx="62%" cy="36%" r="72%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.28} />
          <Stop offset="0.35" stopColor={look.skin} />
          <Stop offset="1" stopColor={look.skinShade} />
        </RadialGradient>
      </Defs>
      {/* hair that falls behind the head */}
      {look.hair === 'long' && <Path d="M38 34 C30 70 34 120 46 140 L60 136 C52 110 52 70 56 40 Z" fill={look.hairColor} />}
      {look.hair === 'ponytail' && <Path d="M40 36 C24 44 22 70 30 92 C36 80 40 62 46 48 Z" fill={look.hairColor} />}
      <Rect x={55} y={70} width={17} height={22} rx={6} fill={look.skinShade} />
      <Ellipse cx={40} cy={50} rx={5.5} ry={7.5} fill={look.skinShade} />
      {look.earrings && <Circle cx={40} cy={60} r={2.6} fill="#F2C14E" />}
      <Ellipse cx={64} cy={46} rx={28} ry={31} fill={look.skin} />
      <Ellipse cx={64} cy={46} rx={28} ry={31} fill={`url(#${id})`} />

      {/* hair on top */}
      {look.hair === 'short' && (
        <Path d="M36 46 C32 18 50 10 66 11 C84 12 95 24 92 40 C86 30 76 25 66 27 C56 24 47 30 44 46 Z" fill={look.hairColor} />
      )}
      {look.hair === 'kid' && (
        <Path
          d="M36 48 C30 16 52 6 68 9 C86 11 96 26 92 42 C88 32 80 24 70 26 C62 30 56 24 50 30 C45 34 44 40 42 48 Z"
          fill={look.hairColor}
        />
      )}
      {look.hair === 'elder' && (
        <G>
          <Path d="M36 50 C32 34 38 22 48 18 C44 28 44 38 44 50 Z" fill={look.hairColor} />
          <Path d="M50 16 C60 12 72 12 80 16 C70 15 60 16 50 18 Z" fill={look.hairColor} />
        </G>
      )}
      {(look.hair === 'long' || look.hair === 'ponytail') && (
        <Path d="M36 50 C30 18 50 8 66 10 C84 11 96 24 92 42 C84 28 74 22 64 22 C54 26 46 34 42 50 Z" fill={look.hairColor} />
      )}

      {/* face */}
      <Path d={`M52 34 Q57 31 62 33 M72 33 Q78 30 84 33`} stroke={browColor} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      {eye(57, 5.2)}
      {eye(77, 5.8)}
      <Path d="M86 48 Q92 56 86 59" stroke={look.skinShade} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Circle cx={53} cy={58} r={5} fill="#F28C82" opacity={0.3} />
      <Circle cx={83} cy={60} r={5} fill="#F28C82" opacity={0.3} />
      {look.moustache && <Path d="M68 61 Q76 57 86 61 Q78 64 68 61 Z" fill={look.moustache} />}
      <Path d="M64 64 Q74 76 86 64 Q75 69 64 64 Z" fill="#7A2B22" />
      <Path d="M66 65 Q75 68.5 84 65 L83 67 Q75 70 67 67 Z" fill="#FFFFFF" />
      {look.bindi && <Circle cx={69} cy={28} r={2.4} fill="#D62F3B" />}
      {look.glasses && (
        <G stroke="#3A3A3A" strokeWidth={1.6} fill="none">
          <Circle cx={57} cy={46} r={8} />
          <Circle cx={77} cy={46} r={8.6} />
          <Path d="M65 45 L68.5 45 M49 45 L40 43" />
        </G>
      )}

      {look.cap && (
        <G>
          <Path d="M34 40 C33 16 50 6 66 7 C84 8 94 19 94 34 L108 37 Q110 43 101 43 L35 43 Z" fill="#1E9450" />
          <Path d="M40 20 Q52 10 66 10" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" opacity={0.35} fill="none" />
          <Path d="M35 40 L94 40" stroke="#13703A" strokeWidth={3} />
          <Circle cx={66} cy={24} r={7.5} fill="#FFFFFF" />
          <Path d="M62 28 Q63 19 71 19 Q70 27 62 28 Z" fill="#2BAA5C" />
        </G>
      )}
    </Svg>
  );
}

// ---------------------------------------------------------------------------------------------

/** A whole figure in its 120 × 300 box (scale it from outside) */
export function ToonFigure({
  look,
  pose = {},
  handF = 'fist',
  handB = 'fist',
  item,
  itemOpacity,
}: {
  look: ToonLook;
  pose?: ToonPose;
  handF?: ToonHand;
  handB?: ToonHand;
  item?: ToonItem;
  itemOpacity?: Num;
}) {
  const hs = look.headScale ?? 1;
  return (
    <Animated.View
      style={{
        width: TOON_W,
        height: TOON_H,
        transform: [{ translateY: (pose.bob ?? 0) as number }],
      }}
    >
      <Arm look={look} back at={SHOULDER_B} sh={pose.shB ?? 6} el={pose.elB ?? -8} hand={handB} />
      <Joint x={HIP_B.x} y={HIP_B.y} ox={LEG.ox} oy={LEG.oy} w={LEG.w} h={LEG.h} rot={pose.hipB}>
        <Leg look={look} back />
      </Joint>
      <Joint x={HIP_F.x} y={HIP_F.y} ox={LEG.ox} oy={LEG.oy} w={LEG.w} h={LEG.h} rot={pose.hipF}>
        <Leg look={look} />
      </Joint>
      <Torso look={look} />
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: TOON_W,
          height: TOON_H,
          transformOrigin: [64, 86, 0],
          transform: [{ scale: hs }],
        }}
      >
        <Head look={look} />
      </View>
      <Arm
        look={look}
        at={SHOULDER_F}
        sh={pose.shF ?? -6}
        el={pose.elF ?? -10}
        hand={handF}
        item={item}
        itemRot={pose.itemRot}
        itemOpacity={itemOpacity}
      />
    </Animated.View>
  );
}

/**
 * Places a figure with its feet centred on (x, feet) at `scale`; `face` is 1 (right) or -1 (left),
 * or an animated value between them. Extra transforms (e.g. walking in) go in `style`.
 */
export function Toon({
  x,
  feet,
  scale,
  face = 1,
  style,
  children,
}: {
  x: number;
  feet: number;
  scale: number;
  face?: Num;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: x - TOON_CX * scale,
          top: feet - TOON_FEET * scale,
          width: TOON_W * scale,
          height: TOON_H * scale,
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          width: TOON_W * scale,
          height: TOON_H * scale,
          transformOrigin: [TOON_CX * scale, 0, 0],
          transform: [{ scaleX: face as number }],
        }}
      >
        <View
          style={{
            width: TOON_W,
            height: TOON_H,
            transformOrigin: [0, 0, 0],
            transform: [{ scale }],
          }}
        >
          {children}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

/** Walk-cycle angles from a 0 → 1 loop value, scaled by `amount` (0 = standing still) */
export function toonWalk(cycle: Animated.Value, amount: Num = 1) {
  const f = (vals: number[]) => {
    const v = cycle.interpolate({
      inputRange: [0, 0.25, 0.5, 0.75, 1],
      outputRange: vals,
    });
    return typeof amount === 'number' && amount === 1 ? v : Animated.multiply(v, amount as Animated.Value);
  };
  return {
    hipF: f([-20, 0, 20, 0, -20]),
    hipB: f([20, 0, -20, 0, 20]),
    armF: f([16, 0, -16, 0, 16]),
    armB: f([-16, 0, 16, 0, -16]),
    bob: f([0, -3, 0, -3, 0]),
  };
}

/** Swach City wheelie bin (green, recycle mark) — 60 × 80 */
export function WheelieBin() {
  return (
    <Svg width={60} height={80} viewBox="0 0 60 80">
      <Defs>
        <LinearGradient id="wb" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#38B56C" />
          <Stop offset="0.6" stopColor="#24A55B" />
          <Stop offset="1" stopColor="#167A40" />
        </LinearGradient>
      </Defs>
      <Ellipse cx={30} cy={77} rx={26} ry={3} fill="#000" opacity={0.18} />
      <Path d="M8 16 L52 16 L48 72 L12 72 Z" fill="url(#wb)" />
      <Rect x={4} y={10} width={52} height={8} rx={3} fill="#167A40" />
      <Rect x={44} y={4} width={10} height={6} rx={2} fill="#555" />
      <G stroke="#FFFFFF" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M24 50 L30 40 L36 50" />
        <Path d="M38 54 L32 58 M22 54 L28 58" />
      </G>
      <Circle cx={14} cy={72} r={5} fill="#2E2E2E" />
      <Line x1={10} y1={30} x2={10} y2={60} stroke="#FFFFFF" strokeWidth={2} opacity={0.3} />
    </Svg>
  );
}
