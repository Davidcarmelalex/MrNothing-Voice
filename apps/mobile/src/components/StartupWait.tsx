import { StyleSheet, Text, View } from 'react-native';

import { space, type, usePalette } from '@/theme/tokens';

import { TwringLockup } from './Brand';

/** Shown in place of the splash when a first-ever open waits on the network for over 3 s. */
export function StartupWait() {
  const palette = usePalette();
  return (
    <View style={[styles.page, { backgroundColor: palette.background }]}>
      <TwringLockup size={24} />
      <Text
        accessibilityLiveRegion="polite"
        accessibilityRole="text"
        style={[type.body, { color: palette.textSecondary }]}
      >
        Still connecting...
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg },
});
