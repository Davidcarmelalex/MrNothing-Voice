import type { Agent } from '@twring/contracts';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { connectionSummary, protocolLabel } from '@/agents/labels';
import { canEditAgent } from '@/agents/shared';
import { twringApi } from '@/api';
import { ErrorNotice } from '@/components/ErrorNotice';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Row } from '@/components/Row';
import { Screen } from '@/components/Screen';
import { useNow } from '@/hooks/useNow';
import { useResource } from '@/hooks/useResource';
import { usePhoneOnline } from '@/net/usePhoneOnline';
import { radius, space, type, usePalette, type Palette } from '@/theme/tokens';

export const COMPUTER_OFFLINE_COPY =
  "Twring can't reach your computer. Make sure it's on and Twring is running there, or pair again.";
export const WEB_ATTENTION_COPY =
  "Twring couldn't reach this agent's web address. Check it is right and online.";
export const AI_APP_COPY = 'This AI app connects to Twring from its own settings.';
export const WORKING_COPY = 'Everything is working.';

type Repair = { label: string; hint: string; open: () => void };

/** The one sentence under the summary, by what is wrong (or not) with this connection. */
export function connectionSentence(agent: Agent): string {
  switch (agent.protocol) {
    case 'mcp-app':
      return AI_APP_COPY;
    case 'cord-connector':
      return agent.connector_online === false || agent.connector_removed === true
        ? COMPUTER_OFFLINE_COPY
        : WORKING_COPY;
    case 'cord-native':
    case 'cord-rest':
    case 'openai-chat':
      return agent.status === 'failing' ? WEB_ATTENTION_COPY : WORKING_COPY;
  }
}

/** The repair for this kind of connection; none for an agent the person cannot edit. */
export function connectionRepair(agent: Agent): Repair | undefined {
  if (!canEditAgent(agent)) return undefined;
  switch (agent.protocol) {
    case 'cord-connector':
      // The same computer pairing again keeps this agent: the server relinks it, no duplicate.
      return {
        label: 'Pair again',
        hint: 'Pairs this computer with Twring again',
        open: () => router.push({ pathname: '/connect', params: { where: 'computer' } }),
      };
    case 'mcp-app':
      return {
        label: 'Reconnect the app',
        hint: 'Opens your connected AI apps',
        open: () => router.push('/settings/connected-apps'),
      };
    case 'cord-native':
    case 'cord-rest':
    case 'openai-chat':
      return {
        label: 'Edit web address',
        hint: 'Change the address or key, then test again',
        open: () => router.push({ pathname: '/connect', params: { agentId: agent.id } }),
      };
  }
}

/** Connection: how Twring reaches this agent, what is wrong if anything, and the one repair. */
export default function ConnectionDetailsScreen() {
  const palette = usePalette();
  const now = useNow();
  const phoneOnline = usePhoneOnline();
  const params = useLocalSearchParams<{ id: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const load = useCallback(
    async (signal: AbortSignal): Promise<Agent> => {
      const api = twringApi();
      if (api === undefined) throw new Error('not configured');
      return api.getAgent(id, signal);
    },
    [id],
  );
  const data = useResource(load);
  const agent = data.data;

  return (
    <Screen back title="Connection">
      {data.error !== undefined && <ErrorNotice error={data.error} onRetry={() => data.reload()} />}
      {agent === undefined ? (
        data.error === undefined && (
          <ActivityIndicator accessibilityLabel="Loading" color={palette.textSecondary} />
        )
      ) : (
        <View style={styles.page}>
          <View style={styles.summary}>
            <Text
              accessibilityRole="header"
              style={[type.bodyEmphasis, { color: palette.textPrimary }]}
            >
              {connectionSummary(agent, now, phoneOnline)}
            </Text>
            <Text style={[type.body, { color: palette.textSecondary }]}>
              {connectionSentence(agent)}
            </Text>
          </View>
          {repairButton(agent)}
          {connectionDetails(agent, palette)}
        </View>
      )}
    </Screen>
  );
}

function repairButton(agent: Agent) {
  const repair = connectionRepair(agent);
  if (repair === undefined) return null;
  return (
    <PrimaryButton label={repair.label} accessibilityHint={repair.hint} onPress={repair.open} />
  );
}

function connectionDetails(agent: Agent, palette: Palette) {
  const editable = canEditAgent(agent);
  const showAddress =
    editable && agent.protocol !== 'mcp-app' && agent.protocol !== 'cord-connector';
  const showModel = agent.protocol === 'openai-chat' && !!agent.model;
  const showKey = editable && agent.protocol !== 'mcp-app';
  return (
    <View style={styles.details}>
      <Text accessibilityRole="header" style={[type.caption, { color: palette.textSecondary }]}>
        Details
      </Text>
      <View
        style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.border }]}
      >
        <Row
          label="Connection method"
          value={protocolLabel(agent.protocol)}
          divider={showAddress || showModel || showKey}
        />
        {showAddress && (
          <Row
            label="Address"
            value={agent.endpoint_url}
            layout="stacked"
            divider={showModel || showKey}
          />
        )}
        {showModel && <Row label="Model" value={agent.model} divider={showKey} />}
        {showKey && (
          <Row
            label="Key"
            value={agent.has_credential ? 'Saved (hidden)' : 'None'}
            divider={false}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.lg },
  summary: { gap: space.xs },
  details: { gap: space.sm },
  group: { borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
});
