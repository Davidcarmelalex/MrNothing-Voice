import { RingSettings } from '@/components/RingSettings';
import { SettingsGroup, SettingsRow } from '@/components/SettingsGroup';
import { usageResetLine, usageSummary } from '@/usage/copy';

import type { Usage } from '../use-settings-data';

/** Today's calling, as the row both the signed-in and signed-out Calls groups end with. */
function usageRow(usage: Usage) {
  if (usage.state !== 'loaded') return undefined;
  const reset = usageResetLine(usage.usage);
  return (
    <SettingsRow
      label="Today's calling"
      value={
        reset !== undefined
          ? [usageSummary(usage.usage), reset].join('\n')
          : usageSummary(usage.usage)
      }
      layout="stacked"
      divider={false}
    />
  );
}

/** Ring settings and today's calling (the Calls rows). */
export function CallsSection({
  title,
  signedIn,
  usage,
  chatsAvailable,
}: {
  title: string;
  signedIn: boolean;
  usage: Usage;
  chatsAvailable: boolean;
}) {
  const row = usageRow(usage);
  if (signedIn) return <RingSettings footer={row} chatsAvailable={chatsAvailable} />;
  return row === undefined ? null : <SettingsGroup title={title}>{row}</SettingsGroup>;
}
