import { router } from 'expo-router';

import { SettingsGroup, SettingsRow } from '@/components/SettingsGroup';
import { languageName } from '@/language/language';
import { useLanguageState } from '@/language/store';

import type { SettingsGroupSpec } from '../groups';

/** The language you speak. Hidden until the server has answered, as before. */
export function LanguageSection({ group }: { group: SettingsGroupSpec }) {
  const language = useLanguageState();
  if (language.status !== 'loaded') return null;
  return (
    <SettingsGroup title={group.title}>
      <SettingsRow
        label="Language you speak"
        value={languageName(language.language)}
        accessibilityHint="Opens the list of languages"
        onPress={() => router.push('/language')}
        divider={false}
      />
    </SettingsGroup>
  );
}
