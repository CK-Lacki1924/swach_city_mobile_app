import { useEffect, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Leaf } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useReduceMotion } from './illustrations/motion';
import { Colors, Fonts } from '../theme';

const SPEED = 45; // dp per second
const SEPARATOR = '   •   ';

// E-03: cleanliness messages scrolling across the Home screen (news-ticker style).
// The text is drawn twice back to back and shifted left by one copy's width, so it loops seamlessly.
export default function AwarenessTicker() {
  const { t } = useTranslation('common');
  const reduceMotion = useReduceMotion();
  const messages = t('ticker', { returnObjects: true }) as unknown;
  const lines = Array.isArray(messages) ? (messages as string[]) : [];
  const text = lines.join(SEPARATOR) + SEPARATOR;
  const [copyWidth, setCopyWidth] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));

  useEffect(() => {
    offset.setValue(0);
    if (!copyWidth || reduceMotion) return;
    const loop = Animated.loop(
      Animated.timing(offset, { toValue: -copyWidth, duration: (copyWidth / SPEED) * 1000, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [offset, copyWidth, reduceMotion]);

  if (lines.length === 0) return null;

  return (
    <View style={styles.bar} accessible accessibilityLabel={lines.join('. ')}>
      <View style={styles.badge}>
        <Leaf size={16} color="#FFFFFF" />
      </View>
      {reduceMotion ? (
        <Text style={[styles.text, styles.static]} numberOfLines={2}>
          {lines[0]}
        </Text>
      ) : (
        // A horizontal ScrollView lets the text keep its natural one-line width
        // (onLayout runs again when the language, and so the text, changes)
        <ScrollView horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false} style={styles.track}>
          <Animated.View style={[styles.row, { transform: [{ translateX: offset }] }]}>
            <Text style={styles.text} onLayout={(e) => setCopyWidth(e.nativeEvent.layout.width)}>
              {text}
            </Text>
            <Text style={styles.text}>{text}</Text>
          </Animated.View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    minHeight: 40,
  },
  badge: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: 12,
    backgroundColor: Colors.primaryDark,
  },
  track: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 22,
    color: '#FFFFFF',
    paddingVertical: 9,
  },
  static: {
    flex: 1,
    paddingHorizontal: 12,
  },
});
