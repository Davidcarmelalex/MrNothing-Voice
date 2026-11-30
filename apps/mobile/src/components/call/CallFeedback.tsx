import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  EMPTY_DRAFT,
  showsIssues,
  withRating,
  type createFeedbackSender,
  type FeedbackDraft,
  type Issue,
} from '../../call/feedback-draft';
import { Field } from '@/components/Field';
import { useActiveServer } from '@/servers/active';
import { space, type, usePalette, radius } from '@/theme/tokens';

const REVEAL_TEXT = 'What went wrong? Choose what applies, or add a note.';

const issues: readonly { label: string; value: Issue }[] = [
  { label: 'Cut me off', value: 'cut_off' },
  { label: 'Misheard me', value: 'misheard' },
  { label: 'Slow replies', value: 'slow' },
];

/** The rating is kept as you tap and sent when you leave the screen: no Send, no Skip. */
export function CallFeedback({ sender }: { sender: ReturnType<typeof createFeedbackSender> }) {
  const palette = usePalette();
  const selfhosted = useActiveServer().kind === 'selfhost';
  const [draft, setDraft] = useState<FeedbackDraft>(EMPTY_DRAFT);
  const change = (next: FeedbackDraft) => {
    setDraft(next);
    sender.update(next);
  };
  const { rating } = draft;
  const revealed = showsIssues(draft);
  // Android reads the polite live region below; iOS needs an explicit announcement.
  useEffect(() => {
    if (revealed && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(REVEAL_TEXT);
  }, [revealed]);

  // Ratings go to Twring's service; a person's own server has no one to send them to.
  if (selfhosted) return null;

  return (
    <View style={styles.container}>
      <Text
        accessibilityRole="header"
        style={[type.headline, styles.centered, { color: palette.textPrimary }]}
      >
        How was the call?
      </Text>
      <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel="Call rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <Pressable
            key={star}
            accessibilityRole="radio"
            accessibilityLabel={`${star} ${star === 1 ? 'star' : 'stars'}`}
            accessibilityState={{ checked: rating === star }}
            onPress={() => change(withRating(draft, star))}
            style={styles.star}
          >
            <Svg width={32} height={32} viewBox="0 0 24 24" accessible={false}>
              <Path
                d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"
                fill={star <= (rating ?? 0) ? palette.accent : 'transparent'}
                stroke={palette.accent}
                strokeWidth={1.5}
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        ))}
      </View>
      {revealed && (
        <>
          <View style={styles.container} accessibilityLiveRegion="polite">
            <Text style={[type.bodyEmphasis, styles.centered, { color: palette.textPrimary }]}>
              What went wrong?
            </Text>
            <View style={styles.chips}>
              {issues.map((issue) => {
                const checked = draft.issues.includes(issue.value);
                return (
                  <Pressable
                    key={issue.value}
                    accessibilityRole="checkbox"
                    accessibilityLabel={issue.label}
                    accessibilityState={{ checked }}
                    onPress={() =>
                      change({
                        ...draft,
                        issues: checked
                          ? draft.issues.filter((value) => value !== issue.value)
                          : [...draft.issues, issue.value],
                      })
                    }
                    style={[
                      styles.chip,
                      {
                        borderColor: checked ? palette.accent : palette.border,
                        backgroundColor: checked ? palette.surfaceRaised : palette.surface,
                      },
                    ]}
                  >
                    <Text style={[type.body, { color: palette.textPrimary }]}>{issue.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <Field
            label="Anything else? (optional)"
            value={draft.note}
            onChangeText={(note) => change({ ...draft, note })}
            maxLength={280}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.md, width: '100%' },
  stars: { flexDirection: 'row', justifyContent: 'center' },
  star: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  // The page is centred: its rating heading and follow-up question are too.
  centered: { textAlign: 'center' },
  chip: {
    minHeight: 48,
    paddingHorizontal: space.md,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
  },
});
