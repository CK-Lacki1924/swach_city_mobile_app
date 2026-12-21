import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg from 'react-native-svg';
import { Bins, Stage, StreetBackdrop } from './illustrations/Street';
import { BagShape, HumanFigure, LOOKS, Look, RIG_FEET, RIG_W, add, gripPoint, mul, useCycle, walkPose } from './illustrations/Rig';
import { useReduceMotion, useSwing } from './illustrations/motion';
import { whenIntroFinished } from '../lib/intro';
import { Colors, Fonts } from '../theme';

// E-02: Home header. A sanitation worker sweeps in from the left to the middle of the street;
// people take turns walking up to the wet/dry bins and dropping their garbage bags in.
// Drawn in the 360 × 240 stage of illustrations/Street.
const K = 0.64; // figure scale in the stage (≈ 96 units tall)
const FEET_Y = 168; // on the footpath
const TOP_Y = FEET_Y - RIG_FEET * K;
const BINS = { left: 262, top: 133, width: 50 };
const BIN_X = { green: BINS.left + BINS.width * 0.25, blue: BINS.left + BINS.width * 0.75 };
const BIN_TOP = BINS.top + 2;
const SWEEP_FROM = -70;
const SWEEP_TO = 118;

export default function HomeHero({ greeting, subtitle }: { greeting: string; subtitle: string }) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReduceMotion();

  return (
    <View accessibilityRole="header">
      <Stage width={width} cropTo={214}>
        <StreetBackdrop />
        <Sweeper still={reduceMotion} />
        {!reduceMotion && (
          <>
            <BinVisitor look={LOOKS.woman} binX={BIN_X.blue} offset={6500} />
            <BinVisitor look={LOOKS.man} binX={BIN_X.green} offset={0} />
          </>
        )}
        <View style={[styles.abs, { left: BINS.left, top: BINS.top }]}>
          <Bins width={BINS.width} />
        </View>
      </Stage>
      <View style={styles.text} pointerEvents="none">
        <Text style={styles.greeting}>{greeting}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

/** Walks in from the left sweeping, then keeps sweeping in the middle of the street */
function Sweeper({ still }: { still: boolean }) {
  const [x] = useState(() => new Animated.Value(still ? SWEEP_TO : SWEEP_FROM));
  const [walking] = useState(() => new Animated.Value(still ? 0 : 1));
  const cycle = useCycle(1300);
  const swing = useSwing(800, { paused: still });

  useEffect(() => {
    if (still) return;
    const anim = Animated.sequence([
      Animated.timing(x, { toValue: SWEEP_TO, duration: 5200, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(walking, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]);
    const cancel = whenIntroFinished(() => anim.start());
    return () => {
      cancel();
      anim.stop();
    };
  }, [x, walking, still]);

  const legs = walkPose(cycle, walking, 0.55);
  const pose = {
    hipF: legs.hipF,
    kneeF: legs.kneeF,
    hipB: legs.hipB,
    kneeB: legs.kneeB,
    bob: legs.bob,
    // Both hands on the broom, reaching forward and down; the broom swishes from the wrist
    shF: add(-28, mul(swing, 8)),
    elF: -30,
    shB: add(-8, mul(swing, 6)),
    elB: -58,
    itemF: add(16, mul(swing, 16)),
  };
  return (
    <Animated.View style={[styles.abs, { left: 0, top: TOP_Y, transform: [{ translateX: x }] }]}>
      <HumanFigure look={LOOKS.worker} pose={pose} scale={K} handF="fist" handB="fist" itemF="broomSweep" />
    </Animated.View>
  );
}

const CARRY = { sh: 6, el: -10 };
const REACH = { sh: -62, el: -8 };
const OFFSTAGE = 372;
const WALK_MS = 2200;
const PERIOD = 13000;

/** Walks in from the right with a bag, drops it in the bin, turns and walks away; repeats */
function BinVisitor({ look, binX, offset }: { look: Look; binX: number; offset: number }) {
  const grip = gripPoint(REACH.sh, REACH.el);
  // Facing left (mirrored), so the hand is at left + K × (RIG_W − grip.x)
  const stopLeft = binX - K * (RIG_W - grip.x);
  const [v] = useState(() => ({
    pos: new Animated.Value(OFFSTAGE),
    walking: new Animated.Value(1),
    reach: new Animated.Value(0),
    inHand: new Animated.Value(1),
    drop: new Animated.Value(0),
    face: new Animated.Value(1), // 1 = facing left, 0 = facing right
  }));
  const cycle = useCycle(1100);

  useEffect(() => {
    const t = (value: Animated.Value, toValue: number, duration: number, easing = Easing.inOut(Easing.quad)) =>
      Animated.timing(value, { toValue, duration, easing, useNativeDriver: true });
    const busy = WALK_MS * 2 + 250 + 450 + 450 + 400 + 220 + 150;
    const anim = Animated.loop(
      Animated.sequence([
        // Start every round from scratch (Animated.loop doesn't restore these on its own)
        t(v.pos, OFFSTAGE, 0),
        t(v.face, 1, 0),
        t(v.walking, 1, 0),
        t(v.reach, 0, 0),
        t(v.inHand, 1, 0),
        t(v.drop, 0, 0),
        Animated.delay(offset),
        t(v.pos, stopLeft, WALK_MS, Easing.linear),
        t(v.walking, 0, 250),
        t(v.reach, 1, 450),
        t(v.inHand, 0, 0),
        t(v.drop, 1, 450, Easing.in(Easing.quad)),
        t(v.reach, 0, 400),
        t(v.face, 0, 220),
        t(v.walking, 1, 150),
        t(v.pos, OFFSTAGE, WALK_MS, Easing.linear),
        Animated.delay(Math.max(0, PERIOD - offset - busy)),
      ]),
    );
    const cancel = whenIntroFinished(() => anim.start());
    return () => {
      cancel();
      anim.stop();
    };
  }, [v, offset, stopLeft]);

  const walk = walkPose(cycle, v.walking, 0.9);
  const pose = {
    ...walk,
    shF: v.reach.interpolate({ inputRange: [0, 1], outputRange: [CARRY.sh, REACH.sh] }),
    elF: v.reach.interpolate({ inputRange: [0, 1], outputRange: [CARRY.el, REACH.el] }),
    // Keep the bag hanging straight down whatever the arm does
    itemF: v.reach.interpolate({ inputRange: [0, 1], outputRange: [-(CARRY.sh + CARRY.el), -(REACH.sh + REACH.el)] }),
  };
  const handY = TOP_Y + K * grip.y;

  return (
    <>
      <Animated.View
        style={[styles.abs, { left: 0, top: TOP_Y, transform: [{ translateX: v.pos }, { scaleX: v.face.interpolate({ inputRange: [0, 1], outputRange: [1, -1] }) }] }]}
      >
        <HumanFigure look={look} pose={pose} scale={K} handF="fist" itemF="bag" itemOpacity={v.inHand} />
      </Animated.View>
      {/* The bag falling into the bin */}
      <Animated.View
        style={[
          styles.abs,
          {
            left: binX - 11 * K,
            top: 0,
            opacity: v.drop.interpolate({ inputRange: [0, 0.01, 0.8, 1], outputRange: [0, 1, 1, 0] }),
            transform: [{ translateY: v.drop.interpolate({ inputRange: [0, 1], outputRange: [handY - 2 * K, BIN_TOP - 10] }) }],
          },
        ]}
      >
        <Svg width={22 * K} height={28 * K} viewBox="0 0 22 28">
          <BagShape />
        </Svg>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  text: {
    position: 'absolute',
    top: 14,
    left: 20,
    right: 120,
  },
  greeting: {
    fontFamily: Fonts.displayBold,
    fontSize: 24,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
