import { expect, it, vi } from 'vitest';

const audio = vi.hoisted(() => ({
  response: { granted: false, canAskAgain: true, status: 'undetermined' } as {
    granted: boolean;
    canAskAgain: boolean;
    status: string;
  },
  fail: false,
}));
vi.mock('expo-audio', () => ({
  AudioModule: {
    getRecordingPermissionsAsync: () =>
      audio.fail ? Promise.reject(new Error('boom')) : Promise.resolve(audio.response),
  },
}));

import { microphonePermission } from './microphone';

it('reads the status without prompting', async () => {
  audio.response = { granted: true, canAskAgain: true, status: 'granted' };
  await expect(microphonePermission.status()).resolves.toBe('granted');
  audio.response = { granted: false, canAskAgain: false, status: 'denied' };
  await expect(microphonePermission.status()).resolves.toBe('blocked');
  audio.response = { granted: false, canAskAgain: true, status: 'denied' };
  await expect(microphonePermission.status()).resolves.toBe('denied');
  audio.response = { granted: false, canAskAgain: true, status: 'undetermined' };
  await expect(microphonePermission.status()).resolves.toBe('undetermined');
  audio.fail = true;
  await expect(microphonePermission.status()).resolves.toBe('undetermined');
});
