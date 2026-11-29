import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { usePalette, radius, callPalette } from '@/theme/tokens';

/** The knob rests at left 3 and slides this far when on (a transform, never a layout prop). */
export const KNOB_TRAVEL = 18;

interface Props {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel: string;
}

export function Toggle({ value, onValueChange, disabled, accessibilityLabel }: Props) {
  const palette = usePalette();
  const reducedMotion = useReducedMotion();
  const position = useSharedValue(value ? KNOB_TRAVEL : 0);
  useEffect(() => {
    const target = value ? KNOB_TRAVEL : 0;
    position.value = reducedMotion ? target : withTiming(target, { duration: 200 });
  }, [position, reducedMotion, value]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: position.value }] }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      hitSlop={{ top: 11, bottom: 11, left: 2, right: 2 }}
      style={[
        styles.track,
        {
          backgroundColor: value ? palette.accent : palette.borderStrong,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Animated.View style={[styles.knob, knob]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 44, height: 26, borderRadius: radius.pill, justifyContent: 'center' },
  knob: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    backgroundColor: callPalette.textPrimary,
  },
});
