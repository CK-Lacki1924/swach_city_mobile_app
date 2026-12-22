// Soft-shaded ("Pixar-inspired", 2.5D) artwork for the Home hero: an Indian residential street,
// a sanitation worker in green with a modern waste cart, garbage, an overflowing community bin,
// trees, birds. Drawn in a 640 × 360 (16:9) stage; moving parts are separate SVGs so they can be
// animated with the Animated API on the native thread.
import { Animated } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

export const NB_W = 640;
export const NB_H = 360;

const C = {
  green: '#2FA463',
  greenDark: '#1F7A46',
  greenDeep: '#175C36',
  mint: '#DDF1E5',
  white: '#FBFCFA',
  skin: '#C98B5A',
  skinLight: '#E3A877',
  skinShadow: '#A86B3E',
  ink: '#2A2421',
};

/** Sky, distant houses, the two front houses, compound wall, footpath and road (static) */
export function NeighbourhoodBackdrop() {
  return (
    <Svg width={NB_W} height={NB_H} viewBox={`0 0 ${NB_W} ${NB_H}`}>
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#BFE6F5" />
          <Stop offset="0.75" stopColor="#EAF7F0" />
        </LinearGradient>
        <RadialGradient id="sun" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFF6D8" stopOpacity={1} />
          <Stop offset="0.35" stopColor="#FFE9A8" stopOpacity={0.8} />
          <Stop offset="1" stopColor="#FFE9A8" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="wallA" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#ECEEE8" />
        </LinearGradient>
        <LinearGradient id="wallB" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#E4F4EA" />
          <Stop offset="1" stopColor="#CFE8DA" />
        </LinearGradient>
        <LinearGradient id="path" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#EEF1EC" />
          <Stop offset="1" stopColor="#D6DCD7" />
        </LinearGradient>
        <LinearGradient id="road" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#9AA3A6" />
          <Stop offset="1" stopColor="#737D81" />
        </LinearGradient>
        <LinearGradient id="tank" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#3A3A3A" />
          <Stop offset="0.4" stopColor="#5A5A5A" />
          <Stop offset="1" stopColor="#262626" />
        </LinearGradient>
        <LinearGradient id="window" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5E8C86" />
          <Stop offset="1" stopColor="#3E6A64" />
        </LinearGradient>
      </Defs>

      <Rect x={0} y={0} width={NB_W} height={280} fill="url(#sky)" />
      <Circle cx={565} cy={62} r={70} fill="url(#sun)" />
      <Circle cx={565} cy={62} r={20} fill="#FFF3C4" />

      {/* Distant skyline, faded by the air */}
      <G fill="#D6EBDF">
        <Rect x={0} y={196} width={46} height={56} rx={3} />
        <Rect x={40} y={180} width={38} height={72} rx={3} />
        <Rect x={84} y={204} width={52} height={48} rx={3} />
        <Rect x={140} y={188} width={34} height={64} rx={3} />
        <Rect x={186} y={210} width={44} height={42} rx={3} />
        <Rect x={300} y={176} width={40} height={76} rx={3} />
      </G>

      {/* House A: white, two floors, balcony, sunshades, black water tank on the roof */}
      <G>
        <Rect x={330} y={128} width={142} height={124} rx={4} fill="url(#wallA)" />
        <Rect x={326} y={122} width={150} height={10} rx={3} fill="#F3F4EF" />
        <Rect x={326} y={130} width={150} height={3} fill={C.green} opacity={0.6} />
        {/* water tank */}
        <Rect x={438} y={96} width={26} height={28} rx={6} fill="url(#tank)" />
        <Ellipse cx={451} cy={96} rx={13} ry={4} fill="#4A4A4A" />
        <Path d="M440 104 H462 M440 112 H462" stroke="#1E1E1E" strokeWidth={1} opacity={0.6} />
        {/* first floor windows with sunshades */}
        {[346, 404].map((x) => (
          <G key={x}>
            <Rect x={x} y={146} width={44} height={34} rx={3} fill="url(#window)" />
            <Path d={`M${x + 11} 146 V180 M${x + 22} 146 V180 M${x + 33} 146 V180`} stroke="#F4F6F2" strokeWidth={1.4} />
            <Rect x={x - 4} y={140} width={52} height={6} rx={2} fill="#E8EBE4" />
            <Rect x={x - 4} y={145} width={52} height={2} fill="#000" opacity={0.08} />
          </G>
        ))}
        {/* balcony */}
        <Rect x={340} y={196} width={120} height={4} rx={2} fill="#E3E6DF" />
        <Path
          d="M344 196 V182 M356 196 V182 M368 196 V182 M380 196 V182 M392 196 V182 M404 196 V182 M416 196 V182 M428 196 V182 M440 196 V182 M452 196 V182"
          stroke={C.green}
          strokeWidth={1.6}
        />
        <Rect x={342} y={181} width={116} height={3} rx={1.5} fill={C.greenDark} />
        <Circle cx={352} cy={178} r={6} fill="#4CC27A" />
        <Rect x={348} y={178} width={8} height={5} fill="#B5673E" />
        {/* door and ground-floor window */}
        <Rect x={350} y={208} width={30} height={44} rx={3} fill="#8A5A3B" />
        <Rect x={354} y={212} width={22} height={18} rx={2} fill="#9D6A48" />
        <Rect x={404} y={212} width={44} height={28} rx={3} fill="url(#window)" />
        <Path d="M415 212 V240 M426 212 V240 M437 212 V240" stroke="#F4F6F2" strokeWidth={1.4} />
      </G>

      {/* House B: pale mint, three floors */}
      <G>
        <Rect x={476} y={94} width={164} height={158} rx={4} fill="url(#wallB)" />
        <Rect x={472} y={88} width={172} height={10} rx={3} fill="#EAF6EE" />
        {[112, 160, 208].map((y) => (
          <G key={y}>
            {[494, 560].map((x) => (
              <G key={x}>
                <Rect x={x} y={y} width={46} height={32} rx={3} fill="url(#window)" />
                <Path d={`M${x + 15} ${y} V${y + 32} M${x + 31} ${y} V${y + 32}`} stroke="#F4F6F2" strokeWidth={1.4} />
                <Rect x={x - 4} y={y - 6} width={54} height={6} rx={2} fill="#F4FAF6" />
              </G>
            ))}
          </G>
        ))}
        <Rect x={486} y={150} width={140} height={4} rx={2} fill="#FFFFFF" />
        <Path
          d="M490 150 V138 M504 150 V138 M518 150 V138 M532 150 V138 M546 150 V138 M560 150 V138 M574 150 V138 M588 150 V138 M602 150 V138 M616 150 V138"
          stroke="#FFFFFF"
          strokeWidth={1.6}
        />
        <Rect x={488} y={137} width={136} height={3} rx={1.5} fill="#FFFFFF" />
      </G>

      {/* Compound wall on the left, white with a green coping */}
      <Rect x={0} y={226} width={318} height={26} fill="#F6F7F3" />
      <Rect x={0} y={222} width={318} height={6} rx={2} fill={C.green} />
      {Array.from({ length: 8 }, (_, i) => (
        <Rect key={i} x={i * 40 + 18} y={228} width={4} height={24} fill="#E3E6DF" />
      ))}

      {/* Footpath, kerb (white / green blocks) and road */}
      <Rect x={0} y={250} width={NB_W} height={20} fill="url(#path)" />
      {Array.from({ length: 17 }, (_, i) => (
        <Rect key={i} x={i * 40} y={268} width={20} height={6} fill={i % 2 ? C.green : '#F7F8F5'} />
      ))}
      {Array.from({ length: 17 }, (_, i) => (
        <Rect key={`w${i}`} x={i * 40 + 20} y={268} width={20} height={6} fill={i % 2 ? '#F7F8F5' : C.green} />
      ))}
      <Rect x={0} y={274} width={NB_W} height={86} fill="url(#road)" />
      <Rect x={0} y={274} width={NB_W} height={6} fill="#000" opacity={0.08} />
      {Array.from({ length: 8 }, (_, i) => (
        <Rect key={`d${i}`} x={i * 86 + 10} y={346} width={44} height={4} rx={2} fill="#F4F6F3" opacity={0.7} />
      ))}
    </Svg>
  );
}

/** Neem tree; `lush` draws the vibrant green version (cross-faded over the dull one) */
export function NeemTree({ lush }: { lush: boolean }) {
  const [a, b, hi] = lush ? ['#2E9E5B', '#4CC27A', '#8FE0A8'] : ['#7C8150', '#999C62', '#B6B47A'];
  return (
    <Svg width={150} height={160} viewBox="0 0 150 160">
      <Defs>
        <RadialGradient id="crown" cx="40%" cy="30%" r="70%">
          <Stop offset="0" stopColor={hi} />
          <Stop offset="0.45" stopColor={b} />
          <Stop offset="1" stopColor={a} />
        </RadialGradient>
        <LinearGradient id="trunk" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#8B5A36" />
          <Stop offset="1" stopColor="#5E3B22" />
        </LinearGradient>
      </Defs>
      <Path d="M70 160 C72 130 66 112 74 92 L82 92 C78 112 86 132 84 160 Z" fill="url(#trunk)" />
      <Path d="M76 110 C64 100 56 98 48 96 M78 104 C90 96 98 92 106 92" stroke="#6E4528" strokeWidth={4} strokeLinecap="round" />
      {[
        [40, 74, 30],
        [108, 72, 32],
        [74, 52, 40],
        [52, 40, 26],
        [100, 38, 26],
        [76, 84, 30],
      ].map(([cx, cy, r], i) => (
        <Circle key={i} cx={cx} cy={cy} r={r} fill="url(#crown)" />
      ))}
    </Svg>
  );
}

/** Coconut palm */
export function Palm({ lush }: { lush: boolean }) {
  const [leaf, leafHi] = lush ? ['#2E9E5B', '#5CCB86'] : ['#858A55', '#A3A56C'];
  return (
    <Svg width={110} height={190} viewBox="0 0 110 190">
      <Defs>
        <LinearGradient id="palmTrunk" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#9C7A55" />
          <Stop offset="1" stopColor="#6F5236" />
        </LinearGradient>
      </Defs>
      <Path d="M58 190 C60 140 50 90 56 44 L64 44 C60 90 70 140 68 190 Z" fill="url(#palmTrunk)" />
      {Array.from({ length: 10 }, (_, i) => (
        <Path key={i} d={`M${57 + (i % 2)} ${60 + i * 13} h9`} stroke="#5E4530" strokeWidth={1.2} />
      ))}
      {[
        'M60 44 C40 30 20 34 4 54 C24 42 40 44 60 48 Z',
        'M60 44 C80 28 98 32 108 52 C90 42 76 44 60 48 Z',
        'M60 44 C46 18 30 10 14 14 C32 20 46 30 58 46 Z',
        'M60 44 C72 16 88 8 102 12 C86 20 74 30 62 46 Z',
        'M60 44 C56 20 60 6 66 0 C66 16 64 30 62 46 Z',
      ].map((d, i) => (
        <Path key={i} d={d} fill={i % 2 ? leafHi : leaf} />
      ))}
      <Circle cx={56} cy={48} r={4} fill="#7A5A2E" />
      <Circle cx={64} cy={49} r={4} fill="#6B4E27" />
    </Svg>
  );
}

export type TrashKind = 'bag' | 'bottle' | 'paper' | 'peel' | 'carryBag' | 'cup' | 'box';

/** Soft-shaded litter, about 30 × 30 */
export function Trash({ kind, size = 30 }: { kind: TrashKind; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 30 30">
      <Defs>
        <RadialGradient id="tBag" cx="35%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#6B7378" />
          <Stop offset="1" stopColor="#1F2427" />
        </RadialGradient>
        <LinearGradient id="tBottle" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#9FD6F0" stopOpacity={0.95} />
          <Stop offset="1" stopColor="#4A9CC6" stopOpacity={0.95} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={15} cy={27} rx={12} ry={2.5} fill="#000" opacity={0.18} />
      {kind === 'bag' && (
        <G>
          <Path d="M13 4 L17 4 L16 8 L14 8 Z" fill="#1B1F22" />
          <Path d="M15 7 C6 8 3 17 5 23 C6.5 27.5 23.5 27.5 25 23 C27 17 24 8 15 7 Z" fill="url(#tBag)" />
          <Path d="M10 12 C9 15 9 19 10 22" stroke="#9AA3A8" strokeWidth={1.2} strokeLinecap="round" fill="none" />
        </G>
      )}
      {kind === 'bottle' && (
        <G transform="rotate(-70 15 18)">
          <Rect x={10} y={8} width={10} height={18} rx={4} fill="url(#tBottle)" />
          <Rect x={12.5} y={3} width={5} height={6} fill="url(#tBottle)" />
          <Rect x={12} y={1.5} width={6} height={3} rx={1} fill="#1F7A46" />
          <Rect x={10} y={14} width={10} height={5} fill="#E8F5EC" />
          <Rect x={11.5} y={9} width={2} height={14} rx={1} fill="#FFFFFF" opacity={0.6} />
        </G>
      )}
      {kind === 'paper' && (
        <G>
          <Path d="M6 15 L12 8 L22 11 L24 20 L16 26 L7 23 Z" fill="#F4F4F0" />
          <Path d="M12 8 L14 16 L7 23 M14 16 L24 20 M14 16 L22 11" stroke="#C9CBC4" strokeWidth={1} fill="none" />
        </G>
      )}
      {kind === 'peel' && (
        <G>
          <Path
            d="M15 12 C12 16 7 19 3 20 C8 22 12 20 15 17 C16 21 19 25 24 26 C21 22 19 18 18 15 C22 15 25 14 28 11 C23 10 18 11 15 12 Z"
            fill="#F2CF45"
          />
          <Path d="M15 12 C17 14 18 15 18 15" stroke="#B8922A" strokeWidth={1} fill="none" />
          <Circle cx={15.5} cy={12} r={1.6} fill="#6B5415" />
        </G>
      )}
      {kind === 'carryBag' && (
        <G>
          <Path d="M8 12 C6 18 7 24 10 26 L22 26 C25 23 25 17 22 12 Z" fill="#F7E7EE" opacity={0.95} />
          <Path d="M10 12 C10 6 13 6 13 12 M18 12 C18 6 21 6 21 12" stroke="#E9C7D6" strokeWidth={1.6} fill="none" />
          <Path d="M11 16 C12 20 12 22 11 24" stroke="#FFFFFF" strokeWidth={1.4} fill="none" />
        </G>
      )}
      {kind === 'cup' && (
        <G transform="rotate(80 15 18)">
          <Path d="M8 8 L22 8 L20 27 L10 27 Z" fill="#FFFFFF" />
          <Rect x={9} y={14} width={12} height={4} fill={C.green} />
          <Ellipse cx={15} cy={8} rx={7} ry={1.6} fill="#E6E8E3" />
        </G>
      )}
      {kind === 'box' && (
        <G>
          <Path d="M6 14 L16 10 L26 14 L26 24 L16 28 L6 24 Z" fill="#D7A86E" />
          <Path d="M6 14 L16 18 L26 14 M16 18 L16 28" stroke="#B5844D" strokeWidth={1} fill="none" />
        </G>
      )}
    </Svg>
  );
}

/** Large green community bin (≈ 76 × 70). `dirty` adds the overflowing heap and the open lid. */
export function CommunityBin({ dirty }: { dirty: boolean }) {
  return (
    <Svg width={96} height={86} viewBox="0 0 96 86">
      <Defs>
        <LinearGradient id="bin" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#3CB873" />
          <Stop offset="0.55" stopColor={C.green} />
          <Stop offset="1" stopColor={C.greenDeep} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={50} cy={82} rx={40} ry={4} fill="#000" opacity={0.18} />
      <Path d="M16 30 L84 30 L78 80 L22 80 Z" fill="url(#bin)" />
      <Rect x={20} y={52} width={60} height={4} fill="#FFFFFF" opacity={0.85} />
      <Path d="M24 34 L27 76" stroke="#FFFFFF" strokeWidth={2} opacity={0.35} strokeLinecap="round" />
      <Circle cx={28} cy={80} r={4} fill="#333" />
      <Circle cx={72} cy={80} r={4} fill="#333" />
      {dirty ? (
        <G>
          {/* lid flipped open */}
          <Path d="M82 30 L94 6 L90 4 L78 28 Z" fill={C.greenDark} />
          {/* overflowing heap */}
          <Path d="M14 32 C16 18 28 12 40 16 C48 6 64 8 70 18 C80 16 88 24 86 32 Z" fill="#6E5B43" />
          <Path d="M24 24 C28 18 34 18 38 22 Z" fill="#2D3436" />
          <Circle cx={52} cy={17} r={7} fill="#2D3436" />
          <Path d="M60 26 L72 22 L74 28 L62 30 Z" fill="#F4F4F0" />
          <Path d="M44 26 L50 20 L54 27 Z" fill="#F2CF45" />
          <Rect x={30} y={10} width={6} height={12} rx={2} fill="#7FC3E6" transform="rotate(30 33 16)" />
          {/* spill on the ground */}
          <Path d="M2 84 C2 76 10 72 18 76 C22 70 30 72 30 80 L30 86 L2 86 Z" fill="#6E5B43" />
          <Circle cx={12} cy={76} r={5} fill="#2D3436" />
          <Path d="M20 78 L28 76 L28 82 Z" fill="#F4F4F0" />
        </G>
      ) : (
        <Path d="M12 30 Q50 18 88 30 L88 33 L12 33 Z" fill={C.greenDark} />
      )}
    </Svg>
  );
}

/** Municipal garbage truck, facing right (290 × 160; wheels drawn separately, centres at
 *  TRUCK_WHEELS, radius TRUCK_WHEEL_R, touching y = 160). Rear loading hopper at the left end
 *  with a step and grab rails for the crew. */
export const TRUCK_W = 290;
export const TRUCK_H = 160;
export const TRUCK_WHEEL_R = 19;
export const TRUCK_WHEELS = [74, 236];
export const TRUCK_HOPPER = { x: 20, y: 74 }; // where tossed garbage goes in
export const TRUCK_STEP_Y = 134; // the crew's feet when riding

export function TruckBody() {
  return (
    <Svg width={TRUCK_W} height={TRUCK_H} viewBox={`0 0 ${TRUCK_W} ${TRUCK_H}`}>
      <Defs>
        <LinearGradient id="tBox" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#D9E4DD" />
        </LinearGradient>
        <LinearGradient id="tCab" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3CC078" />
          <Stop offset="1" stopColor={C.greenDark} />
        </LinearGradient>
        <LinearGradient id="tGlass" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#D6F1FF" />
          <Stop offset="1" stopColor="#7DBBDD" />
        </LinearGradient>
        <LinearGradient id="tHopper" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={C.greenDeep} />
          <Stop offset="1" stopColor={C.greenDark} />
        </LinearGradient>
      </Defs>
      {/* chassis */}
      <Rect x={14} y={120} width={264} height={14} rx={4} fill="#2F3538" />
      {/* compactor body */}
      <Path d="M30 34 Q30 24 40 24 L190 24 Q200 24 200 34 L200 124 L30 124 Z" fill="url(#tBox)" />
      <Rect x={30} y={86} width={170} height={14} fill={C.green} />
      <Rect x={30} y={24} width={170} height={7} rx={3} fill={C.green} />
      <Path d="M44 34 L46 116" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
      {[64, 98, 132, 166].map((x) => (
        <Path key={x} d={`M${x} 36 V82`} stroke="#C9D6CE" strokeWidth={1.5} />
      ))}
      {/* leaf mark on the side */}
      <Circle cx={115} cy={58} r={17} fill={C.mint} />
      <Path d="M104 66 Q106 46 128 46 Q126 66 104 66 Z" fill={C.green} />
      <Path d="M106 64 Q114 56 124 50" stroke="#FFFFFF" strokeWidth={1.4} fill="none" />
      {/* rear hopper, step and rails */}
      <Path d="M4 40 Q4 30 14 30 L34 30 L34 128 L8 128 Q4 128 4 122 Z" fill="url(#tHopper)" />
      <Path d="M9 60 Q9 52 17 52 L30 52 L30 98 L9 98 Z" fill="#1B1F1D" />
      <Path d="M12 56 L28 56" stroke="#3B4A42" strokeWidth={2} />
      <Rect x={0} y={128} width={40} height={7} rx={2} fill="#59636A" />
      <Path d="M3 128 V40 M37 128 V36" stroke="#C7CED2" strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx={8} cy={112} r={3.4} fill="#E2563F" />
      <Circle cx={8} cy={104} r={3.4} fill="#F2B33D" />
      {/* cab */}
      <Path d="M200 56 Q200 46 210 46 L246 46 Q256 46 262 56 L282 92 Q286 98 286 106 L286 124 L200 124 Z" fill="url(#tCab)" />
      <Path d="M246 52 Q252 52 256 58 L272 88 L246 88 Z" fill="url(#tGlass)" />
      <Rect x={210} y={54} width={28} height={30} rx={4} fill="url(#tGlass)" />
      <Path d="M213 58 L222 58" stroke="#FFFFFF" strokeWidth={2} opacity={0.7} />
      <Path d="M242 92 V120" stroke={C.greenDeep} strokeWidth={1.4} />
      <Rect x={226} y={96} width={12} height={3} rx={1.5} fill="#E6F2EA" />
      <Rect x={262} y={58} width={4} height={18} rx={2} fill="#2F3538" />
      <Rect x={276} y={104} width={10} height={8} rx={2} fill="#FFE07A" />
      <Rect x={274} y={118} width={16} height={10} rx={3} fill="#9AA4A8" />
      <Rect x={200} y={112} width={86} height={4} fill="#FFFFFF" opacity={0.85} />
      {/* mudguards */}
      {TRUCK_WHEELS.map((x) => (
        <Path key={x} d={`M${x - 26} 124 A26 26 0 0 1 ${x + 26} 124 Z`} fill="#2F3538" />
      ))}
    </Svg>
  );
}

/** Wheel with spokes so its rotation shows */
export function Wheel({ r }: { r: number }) {
  const d = r * 2;
  return (
    <Svg width={d} height={d} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id="hub" cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#F1F3F2" />
          <Stop offset="1" stopColor="#A7B0AD" />
        </RadialGradient>
      </Defs>
      <Circle cx={20} cy={20} r={19.5} fill="#2E3336" />
      <Circle cx={20} cy={20} r={13} fill="url(#hub)" />
      <Path d="M20 8 V32 M8 20 H32 M11.5 11.5 L28.5 28.5 M28.5 11.5 L11.5 28.5" stroke="#7D8784" strokeWidth={2} />
      <Circle cx={20} cy={20} r={4} fill={C.green} />
    </Svg>
  );
}

/** Small bird with two wings; flap by scaling the wings layer vertically */
export function BirdWings({ color = '#2E3B36' }: { color?: string }) {
  return (
    <Svg width={30} height={16} viewBox="0 0 30 16">
      <Path d="M1 4 Q8 -1 15 8 Q22 -1 29 4 Q22 3 15 11 Q8 3 1 4 Z" fill={color} />
    </Svg>
  );
}

export function BirdBody({ color = '#2E3B36' }: { color?: string }) {
  return (
    <Svg width={30} height={16} viewBox="0 0 30 16">
      <Ellipse cx={15} cy={9} rx={5} ry={2.6} fill={color} />
      <Circle cx={20} cy={8} r={2.2} fill={color} />
      <Path d="M22 8 L25 8.6 L22 9.2 Z" fill="#F2B544" />
    </Svg>
  );
}

/** Small glint shown where garbage was cleared */
export function Glint({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M10 0 L11.6 8.4 L20 10 L11.6 11.6 L10 20 L8.4 11.6 L0 10 L8.4 8.4 Z" fill="#FFFFFF" />
      <Circle cx={10} cy={10} r={2.2} fill="#FFF7C2" />
    </Svg>
  );
}

export type AnimatedNumber = Animated.Value | Animated.AnimatedInterpolation<number>;
