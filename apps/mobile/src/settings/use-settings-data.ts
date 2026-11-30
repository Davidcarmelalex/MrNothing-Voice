import type { MeUsageResponse } from '@twring/contracts';
import { useState } from 'react';

import { twringApi } from '@/api';
import { demoLine } from '@/demo/demo-line';
import { useFocusRefresh } from '@/hooks/foreground';
import { languageStore } from '@/language/store';

export type Usage =
  { state: 'loading' } | { state: 'loaded'; usage: MeUsageResponse } | { state: 'unavailable' };

/**
 * What Settings reads from the server on every visit and every return to the app: today's usage,
 * whether the voice accounts setting exists, and the language. Rows that depend on it read it here.
 */
export function useSettingsData(): { usage: Usage; voiceAccounts: boolean } {
  const [usage, setUsage] = useState<Usage>({ state: 'loading' });
  // Shown only when the server has the feature on (a 404 or any failure hides the row).
  const [voiceAccounts, setVoiceAccounts] = useState(false);

  useFocusRefresh(() => {
    const api = twringApi();
    // Without a configured server, the section simply stays hidden.
    if (api === undefined) return;
    const controller = new AbortController();
    const started = demoLine.generation;
    api.usage(controller.signal).then(
      (result) => {
        setUsage({ state: 'loaded', usage: result });
        // The same answer feeds the demo row: one fetch per visit.
        if (!controller.signal.aborted) demoLine.apply(result, started);
      },
      () => {
        if (!controller.signal.aborted) setUsage({ state: 'unavailable' });
      },
    );
    void languageStore.load(true);
    api.listSpeechKeys(controller.signal).then(
      () => setVoiceAccounts(true),
      () => {
        if (!controller.signal.aborted) setVoiceAccounts(false);
      },
    );
    return () => controller.abort();
  });

  return { usage, voiceAccounts };
}
