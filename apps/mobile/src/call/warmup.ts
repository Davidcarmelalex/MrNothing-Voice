import { mobileEnv } from '@/config/env';
import { activeServerUrl, downloadsServerUrl } from '@/servers/active';

import { prepareLiveKit } from './livekit-transport';

export interface WarmupDeps {
  url: () => string | undefined;
  prepare: (url: string) => Promise<void>;
  now: () => number;
  everyMs?: number;
}

/**
 * Press-in on Call: open the media connection's network path early. Never calls the gateway
 * (POST /v1/calls starts paid speech and agent work), so there is nothing to cancel on press-out.
 */
export function createCallWarmup({ url, prepare, now, everyMs = 60_000 }: WarmupDeps): () => void {
  let lastOk: number | undefined;
  return () => {
    const address = url();
    if (address === undefined) return;
    if (lastOk !== undefined && now() - lastOk < everyMs) return;
    lastOk = now();
    try {
      void prepare(address).catch(() => {
        lastOk = undefined;
      });
    } catch {
      lastOk = undefined;
    }
  };
}

function hostedLiveKitUrl(): string | undefined {
  // A self-hosted server's LiveKit address is only known from its first call: skip it.
  // activeServerUrl() always returns a string, so compare it with the hosted address instead.
  if (activeServerUrl() !== downloadsServerUrl()) return undefined;
  return mobileEnv.ok ? mobileEnv.env.LIVEKIT_PUBLIC_URL : undefined;
}

export const warmCall = createCallWarmup({
  url: hostedLiveKitUrl,
  prepare: prepareLiveKit,
  now: () => Date.now(),
});
