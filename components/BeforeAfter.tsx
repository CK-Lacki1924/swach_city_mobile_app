import { useMemo, useState } from 'react';
import { Image, PanResponder, StyleSheet, Text, View } from 'react-native';
import { ChevronsLeftRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '../lib/colors';
import { Fonts } from '../theme';

const STEP = 10; // % moved per screen-reader swipe up/down

/**
 * The reported photo over the after photo: drag anywhere on it to move the divider.
 * Screen readers treat it as an adjustable control (swipe up/down).
 */
export default function BeforeAfter({ before, after }: { before: string; after: string }) {
  const { t } = useTranslation('complaints');
  const [width, setWidth] = useState(0);
  const [split, setSplit] = useState(50); // % of the width showing the before photo

  const pan = useMemo(() => {
    const moveTo = (x: number) => {
      if (width) setSplit(Math.round(Math.min(100, Math.max(0, (x / width) * 100))));
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
      // a clearly vertical swipe that starts on the photo still scrolls the page
      onPanResponderTerminationRequest: () => true,
      onPanResponderGrant: (e) => moveTo(e.nativeEvent.locationX),
      onPanResponderMove: (e) => moveTo(e.nativeEvent.locationX),
    });
  }, [width]);

  const left = (width * split) / 100;
  return (
    <View>
      <View
        testID="before-after"
        style={styles.frame}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('detailScreen.compareLabel')}
        accessibilityValue={{ min: 0, max: 100, now: split, text: t('detailScreen.compareValue', { before: split, after: 100 - split }) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          setSplit((s) => Math.min(100, Math.max(0, s + (e.nativeEvent.actionName === 'increment' ? STEP : -STEP))))
        }
        {...pan.panHandlers}
      >
        {/* nothing inside takes touches, so locationX is always measured from the frame's left edge */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Image source={{ uri: after }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          {/* the before photo keeps the full width and is cut off by its narrower wrapper */}
          <View style={[styles.clip, { width: left }]}>
            <Image source={{ uri: before }} style={[styles.beforeImage, { width }]} resizeMode="cover" />
          </View>
          <Text style={[styles.tag, styles.tagBefore]}>{t('detailScreen.before')}</Text>
          <Text style={[styles.tag, styles.tagAfter]}>{t('detailScreen.after')}</Text>
          <View style={[styles.divider, { left: left - 1 }]} />
          <View style={[styles.handle, { left: left - 20 }]}>
            <ChevronsLeftRight size={20} color={colors.textPrimary} />
          </View>
        </View>
      </View>
      <Text style={styles.hint}>{t('detailScreen.compareHint')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 4 / 3, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surface3 },
  clip: { position: 'absolute', top: 0, bottom: 0, left: 0, overflow: 'hidden' },
  beforeImage: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  tag: {
    position: 'absolute',
    top: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    color: colors.white,
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  tagBefore: { left: 10, backgroundColor: 'rgba(26,18,13,0.75)' },
  tagAfter: { right: 10, backgroundColor: colors.primary },
  divider: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: colors.white },
  handle: {
    position: 'absolute',
    top: '50%',
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: colors.black,
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  hint: { marginTop: 6, fontFamily: Fonts.bodyRegular, fontSize: 13, color: colors.textMuted },
});
