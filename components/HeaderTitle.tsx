import { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Colors, Fonts } from '../theme';

// Green header used by the tabs and the screens opened on top of them (Report, Teams).
export const greenHeader = {
  headerStyle: { backgroundColor: Colors.primary },
  headerTintColor: '#FFFFFF',
  // Our own <Text>: React Navigation's title is limited to one line, and on Xiaomi (MIUI)
  // phones that line is measured too narrow, so "Home" shows as "Ho…".
  headerTitle: ({ children }: { children: ReactNode }) => <Text style={styles.title}>{children}</Text>,
};

const styles = StyleSheet.create({
  title: {
    color: '#FFFFFF',
    fontFamily: Fonts.displaySemiBold,
    fontSize: 18,
  },
});
