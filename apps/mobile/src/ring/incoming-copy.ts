import type { MicrophonePermission } from '../call/transport';

import { endedCopy, type EndedWhy } from './invite-state';

export const REPLY_DECLINES = 'This declines the call.';

export function answerLabel(input: { aiApp: boolean; answering: boolean }): string {
  if (input.answering) return 'Connecting…';
  return input.aiApp ? 'Open chat' : 'Answer';
}

export function micOffLine(permission: MicrophonePermission): string | undefined {
  if (permission === 'denied') return 'Your microphone is off. Answer asks for it first.';
  if (permission === 'blocked')
    return 'Your microphone is off for Twring. Turn it on in Settings to talk.';
  return undefined;
}

/** Said to screen readers before the screen closes (spec 5.8). */
export function endedAnnouncement(why: EndedWhy): string {
  const copy = endedCopy(why);
  return `${copy.title}. ${copy.detail}`;
}
