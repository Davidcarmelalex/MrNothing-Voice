import { AudioModule } from 'expo-audio';

import type { MicrophonePermission, MicrophonePermissionService } from '@/call/transport';

/**
 * iOS (and any platform without an Android-style runtime request): the system prompt appears on
 * first microphone capture, and a denial surfaces as a capture error the controller maps to
 * MIC_PERMISSION_DENIED. Android overrides this in microphone.android.ts.
 */
export const microphonePermission: MicrophonePermissionService = {
  request: () => Promise.resolve('undetermined'),
  async status(): Promise<MicrophonePermission> {
    try {
      const response = await AudioModule.getRecordingPermissionsAsync();
      if (response.granted) return 'granted';
      if (String(response.status) === 'undetermined') return 'undetermined';
      return response.canAskAgain ? 'denied' : 'blocked';
    } catch {
      return 'undetermined';
    }
  },
};
