import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import {
  BirdBody,
  BirdWings,
  CommunityBin,
  Glint,
  NB_H,
  NB_W,
  NeemTree,
  NeighbourhoodBackdrop,
  Palm,
  TRUCK_H,
  TRUCK_HOPPER,
  TRUCK_STEP_Y,
  TRUCK_WHEELS,
  TRUCK_WHEEL_R,
  Trash,
  TrashKind,
  TruckBody,
  Wheel,
} from './illustrations/Neighbourhood';
import { TOON, Toon, ToonFigure, toonWalk } from './illustrations/Toon';
import { Num, add, mul, useCycle } from './illustrations/Rig';
import { useReduceMotion, useSwing } from './illustrations/motion';
import { whenIntroFinished } from '../lib/intro';
import { Colors, Fonts } from '../theme';

const SKY_TOP = '#BFE6F5'; // matches the top of the backdrop's sky gradient

// E-02 (v3): Home hero, soft-shaded 2.5D. A littered neighbourhood street with an overflowing bin
// and dusty air; a green garbage truck drives in with two workers on its back step. One sweeps
// the road and the litter goes into the truck's hopper; the other takes the full bag out of the
// bin, collects the roadside litter on the way back and tosses the bag in. They hop back on and
// the truck drives off; the air clears, the trees turn green, birds fly over. 9-second loop;
// still when the OS asks to reduce motion. Stage: 640 × 360 (illustrations/Neighbourhood).
const LOOP_MS = 9000;
const RESET_FROM = 0.95; // from here the street dirties again, while the truck is off screen
const RESET_TO = 0.99;
const SKY_EXTRA = 60; // extra sky above the stage, so the heading and button sit clear of the street

const TRUCK_GROUND = 318; // wheels touch the road here
const TRUCK_TOP = TRUCK_GROUND - TRUCK_H;
const RIDE_Y = TRUCK_TOP + TRUCK_STEP_Y; // feet of the crew on the back step
const FRONT_Y = 346; // feet of the crew on the road, in front of the truck
const PATH_Y = 282; // feet on the footpath, at the bin
const K = 0.42; // crew scale
const HOPPER = { x: 170 + TRUCK_HOPPER.x, y: TRUCK_TOP + TRUCK_HOPPER.y }; // when parked

// Truck's left edge over the loop: drives in, parks, drives off (eased by the keyframes)
const TRUCK_T = [0, 0.06, 0.12, 0.17, 0.2, 0.78, 0.82, 0.87, 0.92, 0.96, 1];
const TRUCK_X = [-330, -120, 60, 150, 170, 170, 190, 290, 480, 720, 720];
const riding = (dx: number): [number, number][] => TRUCK_T.map((t, i) => [t, TRUCK_X[i] + dx]);

/** t → value through keyframes [t, value] (t from 0 to 1, increasing) */
const kf = (t: Animated.Value, frames: [number, number][]) =>
  t.interpolate({
    inputRange: frames.map((f) => f[0]),
    outputRange: frames.map((f) => f[1]),
  });

// Crew paths. A sweeps the left of the road; B fetches the bag from the bin and collects on the right.
const A_X: [number, number][] = [
  ...riding(6).slice(0, 5),
  [0.23, 168],
  [0.3, 30],
  [0.62, 150],
  [0.66, 168],
  [0.7, 176],
  ...riding(6).slice(5),
];
const A_Y: [number, number][] = [
  [0, RIDE_Y],
  [0.2, RIDE_Y],
  [0.215, RIDE_Y - 12],
  [0.23, FRONT_Y],
  [0.66, FRONT_Y],
  [0.68, RIDE_Y - 12],
  [0.7, RIDE_Y],
  [1, RIDE_Y],
];
const A_FACE: [number, number][] = [
  [0, 1],
  [0.229, 1],
  [0.23, -1],
  [0.299, -1],
  [0.3, 1],
  [1, 1],
];
const A_WALK: [number, number][] = [
  [0, 0],
  [0.229, 0],
  [0.23, 1],
  [0.3, 1],
  [0.305, 0.6],
  [0.62, 0.6],
  [0.625, 1],
  [0.66, 1],
  [0.665, 0],
  [1, 0],
];
const A_SWEEP: [number, number][] = [
  [0, 0],
  [0.3, 0],
  [0.315, 1],
  [0.61, 1],
  [0.625, 0],
  [1, 0],
];
const A_RIDE: [number, number][] = [
  [0, 1],
  [0.2, 1],
  [0.22, 0],
  [0.68, 0],
  [0.7, 1],
  [1, 1],
];

const B_X: [number, number][] = [
  ...riding(28).slice(0, 5),
  [0.23, 206],
  [0.36, 440],
  [0.4, 466],
  [0.46, 466],
  [0.5, 440],
  [0.62, 214],
  [0.65, 214],
  [0.7, 204],
  [0.72, 198],
  ...riding(28).slice(5),
];
const B_Y: [number, number][] = [
  [0, RIDE_Y],
  [0.2, RIDE_Y],
  [0.215, RIDE_Y - 12],
  [0.23, FRONT_Y],
  [0.36, FRONT_Y],
  [0.4, PATH_Y],
  [0.46, PATH_Y],
  [0.5, FRONT_Y],
  [0.68, FRONT_Y],
  [0.7, RIDE_Y - 12],
  [0.72, RIDE_Y],
  [1, RIDE_Y],
];
const B_FACE: [number, number][] = [
  [0, 1],
  [0.46, 1],
  [0.461, -1],
  [0.72, -1],
  [0.721, 1],
  [1, 1],
];
const B_WALK: [number, number][] = [
  [0, 0],
  [0.229, 0],
  [0.23, 1],
  [0.4, 1],
  [0.405, 0],
  [0.46, 0],
  [0.465, 1],
  [0.62, 1],
  [0.625, 0],
  [0.65, 0],
  [0.655, 1],
  [0.715, 1],
  [0.72, 0],
  [1, 0],
];
const B_REACH: [number, number][] = [
  [0, 0],
  [0.4, 0],
  [0.415, 1],
  [0.44, 1],
  [0.455, 0],
  [1, 0],
];
const B_TOSS: [number, number][] = [
  [0, 0],
  [0.62, 0],
  [0.632, 1],
  [0.645, 0],
  [1, 0],
];
const B_BAG: [number, number][] = [
  [0, 0],
  [0.43, 0],
  [0.432, 1],
  [0.628, 1],
  [0.63, 0],
  [1, 0],
];
const B_RIDE: [number, number][] = [
  [0, 1],
  [0.2, 1],
  [0.22, 0],
  [0.7, 0],
  [0.72, 1],
  [1, 1],
];
const BIN_EMPTIED = 0.43;

type Piece = {
  x: number;
  bottom: number;
  kind: TrashKind;
  size: number;
  at: number;
  to: 'hopper' | 'bag' | 'bin';
};
const aSweeps = (x: number) => 0.31 + (0.31 * (x - 60)) / 120; // when A's brush reaches x
const bPasses = (x: number) => 0.5 + (0.12 * (440 - x - 8)) / 226; // when B, walking back, reaches x
const LITTER: Piece[] = [
  { x: 70, bottom: 352, kind: 'bag', size: 44, at: aSweeps(70), to: 'hopper' },
  {
    x: 102,
    bottom: 338,
    kind: 'bottle',
    size: 36,
    at: aSweeps(102),
    to: 'hopper',
  },
  {
    x: 132,
    bottom: 356,
    kind: 'paper',
    size: 36,
    at: aSweeps(132),
    to: 'hopper',
  },
  {
    x: 162,
    bottom: 342,
    kind: 'carryBag',
    size: 40,
    at: aSweeps(162),
    to: 'hopper',
  },
  { x: 250, bottom: 352, kind: 'peel', size: 36, at: bPasses(250), to: 'bag' },
  { x: 300, bottom: 340, kind: 'cup', size: 32, at: bPasses(300), to: 'bag' },
  { x: 360, bottom: 354, kind: 'box', size: 38, at: bPasses(360), to: 'bag' },
  {
    x: 410,
    bottom: 342,
    kind: 'bottle',
    size: 34,
    at: bPasses(410),
    to: 'bag',
  },
  { x: 548, bottom: 274, kind: 'paper', size: 32, at: 0.415, to: 'bin' },
  { x: 604, bottom: 278, kind: 'bottle', size: 32, at: 0.425, to: 'bin' },
];
const BIN = { left: 470, top: 190 };
const NEEM = { left: 250, top: 94 };
const PALM = { left: 570, top: 74 };

export default function NeighbourhoodHero({ greeting, subtitle }: { greeting: string; subtitle: string }) {
  const { width } = useWindowDimensions();
  const k = width / NB_W;
  const still = useReduceMotion();
  // Master clock, 0 → 1 per loop; with reduced motion it rests mid-clean-up
  const [t] = useState(() => new Animated.Value(0));
  // Draw the street only once the launch animation is over, so building it doesn't hold up the launch
  const [shown, setShown] = useState(false);
  useEffect(() => whenIntroFinished(() => setShown(true)), []);

  useEffect(() => {
    if (still) {
      t.setValue(0.45);
      return;
    }
    t.setValue(0);
    const loop = Animated.loop(
      Animated.timing(t, {
        toValue: 1,
        duration: LOOP_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const cancel = whenIntroFinished(() => loop.start());
    return () => {
      cancel();
      loop.stop();
    };
  }, [t, still]);

  const fade = (from: number, to: number, a = 0, b = 1) =>
    t.interpolate({
      inputRange: [0, from, to, RESET_FROM, RESET_TO, 1],
      outputRange: [a, a, b, b, a, a],
    });
  const binClean = fade(BIN_EMPTIED, BIN_EMPTIED + 0.01);

  return (
    <View accessibilityRole="header">
      <View
        style={{
          width,
          height: (NB_H + SKY_EXTRA) * k,
          overflow: 'hidden',
          backgroundColor: SKY_TOP,
        }}
      >
        {shown && (
          <View style={[styles.stage, { marginTop: SKY_EXTRA * k, transform: [{ scale: k }] }]}>
            <NeighbourhoodBackdrop />
            <Clouds still={still} />

            {/* trees: the green version fades in over the dusty one */}
            <View style={[styles.abs, NEEM]}>
              <NeemTree lush={false} />
              <Animated.View style={[styles.abs, { opacity: fade(0.4, 0.62) }]}>
                <NeemTree lush />
              </Animated.View>
            </View>
            <View style={[styles.abs, PALM]}>
              <Palm lush={false} />
              <Animated.View style={[styles.abs, { opacity: fade(0.5, 0.72) }]}>
                <Palm lush />
              </Animated.View>
            </View>

            {/* community bin, overflowing until the crew empties it */}
            <View style={[styles.abs, BIN]}>
              <Animated.View
                style={{
                  opacity: binClean.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 0],
                  }),
                }}
              >
                <CommunityBin dirty />
              </Animated.View>
              <Animated.View style={[styles.abs, { opacity: binClean }]}>
                <CommunityBin dirty={false} />
              </Animated.View>
            </View>
            {LITTER.filter((p) => p.to === 'bin').map((p, i) => (
              <LitterPiece key={i} piece={p} t={t} />
            ))}
            <GlintAt t={t} x={BIN.left + 48} y={BIN.top + 14} at={BIN_EMPTIED} size={26} />

            {/* dusty air that clears as the street is cleaned */}
            <Animated.View pointerEvents="none" style={[styles.haze, { opacity: fade(0.25, 0.72, 0.3, 0) }]} />

            <Truck t={t} />

            {LITTER.filter((p) => p.to !== 'bin').map((p, i) => (
              <LitterPiece key={i} piece={p} t={t} />
            ))}
            <TossedBag t={t} />

            <Crew t={t} still={still} />
            <Birds t={t} />
          </View>
        )}
      </View>

      <View style={styles.text} pointerEvents="box-none">
        <Text style={styles.greeting}>{greeting}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function Truck({ t }: { t: Animated.Value }) {
  const x = t.interpolate({ inputRange: TRUCK_T, outputRange: TRUCK_X });
  const wheel = t.interpolate({
    inputRange: TRUCK_T,
    outputRange: TRUCK_X.map((v) => `${((v * 180) / Math.PI / TRUCK_WHEEL_R).toFixed(1)}deg`),
  });
  return (
    <Animated.View style={[styles.abs, { left: 0, top: TRUCK_TOP, transform: [{ translateX: x }] }]}>
      <Svg width={300} height={TRUCK_H + 12} style={styles.abs}>
        <Ellipse cx={150} cy={TRUCK_H + 2} rx={150} ry={9} fill="#000" opacity={0.2} />
      </Svg>
      <TruckBody />
      {TRUCK_WHEELS.map((cx) => (
        <Animated.View
          key={cx}
          style={[
            styles.abs,
            {
              left: cx - TRUCK_WHEEL_R,
              top: TRUCK_H - 2 * TRUCK_WHEEL_R,
              transform: [{ rotate: wheel }],
            },
          ]}
        >
          <Wheel r={TRUCK_WHEEL_R} />
        </Animated.View>
      ))}
    </Animated.View>
  );
}

/** The two crew members, positioned and posed from the master clock */
function Crew({ t, still }: { t: Animated.Value; still: boolean }) {
  const step = useCycle(560);
  const brush = useSwing(520, { paused: still });

  // A: brush in hand; sweeps the left of the road
  const aWalk = toonWalk(step, still ? 0 : kf(t, A_WALK));
  const aSweep = kf(t, A_SWEEP);
  const aRide = kf(t, A_RIDE);
  const mix = (env: Num, a: number, b: number) => add(a, mul(env, b - a));
  const aPose = {
    hipF: aWalk.hipF,
    hipB: aWalk.hipB,
    bob: aWalk.bob,
    shF: add(mix(aSweep, -12, -40), mul(mul(brush, 18), aSweep)),
    elF: mix(aSweep, -40, -30),
    itemRot: mix(aSweep, 52, 35),
    // back hand on the grab rail while riding
    shB: add(mix(aRide, 6, -168), mul(aWalk.armB, 0.8)),
    elB: mix(aRide, -8, 4),
  };

  // B: takes the bag out of the bin, carries it and tosses it into the hopper
  const bWalk = toonWalk(step, still ? 0 : kf(t, B_WALK));
  const bReach = kf(t, B_REACH);
  const bToss = kf(t, B_TOSS);
  const bRide = kf(t, B_RIDE);
  const bShF = add(add(add(-6, mul(bReach, -144)), mul(bToss, -100)), mul(bWalk.armF, 0.5));
  const bElF = add(-18, mul(bReach, 8));
  const bPose = {
    hipF: bWalk.hipF,
    hipB: bWalk.hipB,
    bob: bWalk.bob,
    shF: bShF,
    elF: bElF,
    itemRot: mul(add(bShF, bElF), -1), // the bag hangs straight down
    shB: add(mix(bRide, 6, -168), mul(bWalk.armB, 0.8)),
    elB: mix(bRide, -8, 4),
  };

  const place = (xs: [number, number][], ys: [number, number][]) => ({
    transform: [{ translateX: kf(t, xs) }, { translateY: kf(t, ys) }],
  });
  return (
    <>
      <Animated.View style={[styles.abs, { left: 0, top: 0 }, place(B_X, B_Y)]}>
        <Shadow />
        <Toon x={0} feet={0} scale={K} face={kf(t, B_FACE)}>
          <ToonFigure look={TOON.workerWoman} pose={bPose} item="bag" itemOpacity={kf(t, B_BAG)} />
        </Toon>
      </Animated.View>
      <Animated.View style={[styles.abs, { left: 0, top: 0 }, place(A_X, A_Y)]}>
        <Shadow />
        <Toon x={0} feet={0} scale={K} face={kf(t, A_FACE)}>
          <ToonFigure look={TOON.workerMan} pose={aPose} item="brush" />
        </Toon>
      </Animated.View>
    </>
  );
}

function Shadow() {
  return (
    <Svg width={44} height={10} style={[styles.abs, { left: -22, top: -5 }]}>
      <Ellipse cx={22} cy={5} rx={20} ry={4} fill="#000" opacity={0.2} />
    </Svg>
  );
}

/** A piece of garbage: swept into the hopper, picked up into B's bag, or cleared with the bin */
function LitterPiece({ piece, t }: { piece: Piece; t: Animated.Value }) {
  const a = piece.at;
  const cy = piece.bottom - piece.size / 2;
  const dur = piece.to === 'hopper' ? 0.04 : 0.02;
  const [dx, dy] = piece.to === 'hopper' ? [HOPPER.x - piece.x, HOPPER.y - cy] : piece.to === 'bag' ? [-8, -34] : [-40, -40];
  const apex = piece.to === 'hopper' ? Math.min(dy, 0) - 50 : dy - 6;
  const opacity = t.interpolate({
    inputRange: [0, a, a + dur * 0.85, a + dur, RESET_FROM, RESET_TO, 1],
    outputRange: [1, 1, 1, 0, 0, 1, 1],
  });
  // back = 0 while it grows back for the next loop, so it reappears in place
  const back = t.interpolate({
    inputRange: [0, RESET_FROM, RESET_FROM + 0.001, 1],
    outputRange: [1, 1, 0, 0],
  });
  const tx = t.interpolate({
    inputRange: [0, a, a + dur, 1],
    outputRange: [0, 0, dx, dx],
  });
  const ty = t.interpolate({
    inputRange: [0, a, a + dur / 2, a + dur, 1],
    outputRange: [0, 0, apex, dy, dy],
  });
  const scale = t.interpolate({
    inputRange: [0, a, a + dur, RESET_FROM, RESET_TO, 1],
    outputRange: [1, 1, 0.5, 0.5, 1, 1],
  });
  return (
    <>
      <Animated.View
        style={[
          styles.abs,
          {
            left: piece.x - piece.size / 2,
            top: piece.bottom - piece.size,
            opacity,
            transform: [{ translateX: Animated.multiply(tx, back) }, { translateY: Animated.multiply(ty, back) }, { scale }],
          },
        ]}
      >
        <Trash kind={piece.kind} size={piece.size} />
      </Animated.View>
      <GlintAt t={t} x={piece.x} y={cy} at={a} />
    </>
  );
}

/** B's full bag, flying from her hand into the hopper */
function TossedBag({ t }: { t: Animated.Value }) {
  const a = 0.628;
  const from = { x: 196, y: 252 };
  const r = [0, a, a + 0.012, a + 0.025, 1];
  return (
    <Animated.View
      style={[
        styles.abs,
        {
          left: from.x - 16,
          top: from.y - 16,
          opacity: t.interpolate({
            inputRange: [0, a - 0.001, a, a + 0.022, a + 0.026, 1],
            outputRange: [0, 0, 1, 1, 0, 0],
          }),
          transform: [
            {
              translateX: t.interpolate({
                inputRange: r,
                outputRange: [0, 0, (HOPPER.x - from.x) / 2, HOPPER.x - from.x, HOPPER.x - from.x],
              }),
            },
            {
              translateY: t.interpolate({
                inputRange: r,
                outputRange: [0, 0, -36, HOPPER.y - from.y, HOPPER.y - from.y],
              }),
            },
            {
              rotate: t.interpolate({
                inputRange: [0, a, a + 0.025, 1],
                outputRange: ['0deg', '0deg', '-120deg', '-120deg'],
              }),
            },
          ],
        },
      ]}
    >
      <Trash kind="bag" size={34} />
    </Animated.View>
  );
}

function GlintAt({ t, x, y, at, size = 20 }: { t: Animated.Value; x: number; y: number; at: number; size?: number }) {
  const pop = t.interpolate({
    inputRange: [0, at, at + 0.02, at + 0.05, 1],
    outputRange: [0, 0, 1, 0, 0],
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.abs,
        {
          left: x - size / 2,
          top: y - size / 2,
          opacity: pop,
          transform: [
            { scale: pop },
            {
              rotate: pop.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', '45deg'],
              }),
            },
          ],
        },
      ]}
    >
      <Glint size={size} />
    </Animated.View>
  );
}

const BIRDS = [
  { y: 120, delay: 0, size: 1.2 },
  { y: 100, delay: 0.025, size: 1 },
  { y: 140, delay: 0.04, size: 1.1 },
];

/** A small flock flying in over the houses once the air has cleared, climbing out of the top */
function Birds({ t }: { t: Animated.Value }) {
  const flap = useCycle(340);
  const wings = flap.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, -0.5, 1],
  });
  return (
    <>
      {BIRDS.map((b, i) => {
        const from = 0.6 + b.delay;
        const x = t.interpolate({
          inputRange: [0, from, from + 0.3, 1],
          outputRange: [NB_W + 10, NB_W + 10, 330, 330],
        });
        const y = t.interpolate({
          inputRange: [0, from, from + 0.3, 1],
          outputRange: [b.y, b.y, -SKY_EXTRA - 30, -SKY_EXTRA - 30],
        });
        return (
          <Animated.View
            key={i}
            style={[
              styles.abs,
              {
                left: 0,
                top: 0,
                transform: [{ translateX: x }, { translateY: y }, { scaleX: -b.size }, { scaleY: b.size }],
              },
            ]}
          >
            <BirdBody />
            <Animated.View style={[styles.abs, { transform: [{ scaleY: wings }] }]}>
              <BirdWings />
            </Animated.View>
          </Animated.View>
        );
      })}
    </>
  );
}

function Clouds({ still }: { still: boolean }) {
  const drift = useSwing(16000, { paused: still });
  const x = drift.interpolate({ inputRange: [0, 1], outputRange: [0, 40] });
  return (
    <Animated.View style={[styles.abs, { left: 0, top: 0, transform: [{ translateX: x }] }]} pointerEvents="none">
      <Svg width={NB_W} height={140}>
        <Ellipse cx={380} cy={46} rx={46} ry={13} fill="#FFFFFF" opacity={0.85} />
        <Ellipse cx={404} cy={36} rx={26} ry={14} fill="#FFFFFF" opacity={0.85} />
        <Ellipse cx={470} cy={92} rx={34} ry={9} fill="#FFFFFF" opacity={0.7} />
        <Ellipse cx={210} cy={140} rx={40} ry={9} fill="#FFFFFF" opacity={0.6} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  stage: { width: NB_W, height: NB_H, transformOrigin: '0 0' },
  haze: {
    position: 'absolute',
    left: 0,
    top: -SKY_EXTRA,
    width: NB_W,
    height: NB_H + SKY_EXTRA,
    backgroundColor: '#B8A47A',
  },
  text: { position: 'absolute', top: 14, left: 18, right: 130 },
  greeting: {
    fontFamily: Fonts.displayBold,
    fontSize: 24,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
