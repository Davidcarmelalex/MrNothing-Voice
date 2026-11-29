import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import type { MicrophonePermission } from '@/call/transport';
import { microphonePermission } from '@/platform/microphone';
import { ringPlatform } from '@/platform/ring';

import { readinessRows, type ReadinessId, type ReadinessRow } from './readiness';
import { allowNotifications } from './service';

function manufacturer(): string | undefined {
  const constants = Platform.constants as { Manufacturer?: unknown };
  return typeof constants.Manufacturer === 'string' ? constants.Manufacturer : undefined;
}

/** The readiness rows, re-read whenever the app comes back (from system settings, usually). */
export function useReadiness(): { rows: ReadinessRow[]; fix(id: ReadinessId): Promise<void> } {
  const [ring, setRing] = useState(() => ringPlatform.permissions());
  const [microphone, setMicrophone] = useState<MicrophonePermission>('undetermined');
  const refresh = useCallback(() => {
    void microphonePermission.status().then((status) => {
      setRing(ringPlatform.permissions());
      setMicrophone(status);
    });
  }, []);
  useEffect(() => {
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const fix = useCallback(
    async (id: ReadinessId) => {
      switch (id) {
        case 'notifications':
          if (ring.notifications || !(await allowNotifications())) {
            ringPlatform.openNotificationSettings();
          }
          break;
        case 'microphone': {
          // status() cannot tell a denial from "never asked" on Android, so always try the prompt.
          // Open system settings only when blocked: a person who just tapped "Don't allow" is not
          // thrown into Settings. A second tap re-prompts, and Android's second decline comes back
          // as blocked, so the button never does nothing twice.
          const result = await microphonePermission.request();
          const stuck =
            result === 'blocked' ||
            (result === 'undetermined' && (await microphonePermission.status()) === 'blocked');
          if (stuck) await Linking.openSettings();
          break;
        }
        case 'fullScreen':
          ringPlatform.openFullScreenIntentSettings();
          break;
        case 'battery':
          ringPlatform.openAppSettings();
          break;
        case 'dnd':
          ringPlatform.openRingChannelSettings();
          break;
      }
      refresh();
    },
    [refresh, ring.notifications],
  );

  const rows = readinessRows({
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    ringSupported: ringPlatform.supported,
    ring,
    microphone,
    ...(Platform.OS === 'android' && { manufacturer: manufacturer() }),
  });
  return { rows, fix };
}
