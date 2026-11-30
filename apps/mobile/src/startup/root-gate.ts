/** What the root draws while it waits, and when the app may mount (spec 5.1, 5.3). */
export type RootRender = 'nothing' | 'startup-wait' | 'app';

/**
 * The app mounts only once the session, access, fonts and the opening link are known, and, for a
 * member, once first run is decided for this account, so the first screen drawn is the right one.
 * A cold start into a link (an incoming call, a shortcut) never waits for, or goes to, first run.
 */
export function rootGate(input: {
  loading: boolean;
  accessPending: boolean;
  fontsReady: boolean;
  linkKnown: boolean;
  member: boolean;
  firstRunDecided: boolean;
  deepLink: boolean;
  slow: boolean;
  redesign: boolean;
}): RootRender {
  const firstRunPending = input.member && !input.deepLink && !input.firstRunDecided;
  const waiting =
    input.loading ||
    input.accessPending ||
    !input.fontsReady ||
    !input.linkKnown ||
    firstRunPending;
  if (!waiting) return 'app';
  return input.slow && input.redesign ? 'startup-wait' : 'nothing';
}

/** The app was opened into a screen other than the start, such as twring://incoming/abc. */
export function isDeepLink(url: string | null | undefined): boolean {
  if (url === null || url === undefined || url === '') return false;
  const match = /^([a-z][a-z0-9+.-]*):\/\/([^?#]*)/i.exec(url);
  if (match === null) return false;
  const scheme = (match[1] ?? '').toLowerCase();
  let path = match[2] ?? '';
  // Web links carry a host before the path.
  if (scheme === 'http' || scheme === 'https')
    path = path.slice(path.indexOf('/') + 1 || path.length);
  path = path.replace(/^\/+|\/+$/g, '');
  // Development builds open through the dev client's own link.
  return path !== '' && !path.startsWith('expo-development-client');
}
