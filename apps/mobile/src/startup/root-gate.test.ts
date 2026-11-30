import { describe, expect, it } from 'vitest';

import { isDeepLink, rootGate } from './root-gate';

const base = {
  loading: false,
  accessPending: false,
  fontsReady: true,
  linkKnown: true,
  member: true,
  firstRunDecided: true,
  deepLink: false,
  slow: false,
  redesign: true,
};

describe('rootGate', () => {
  it('signed out: the app mounts once the session is read', () => {
    expect(rootGate({ ...base, member: false, firstRunDecided: false, loading: true })).toBe(
      'nothing',
    );
    expect(rootGate({ ...base, member: false, firstRunDecided: false })).toBe('app');
  });

  it('cold open signed in, first run seen or a saved list: mounts once decided', () => {
    expect(rootGate({ ...base, firstRunDecided: false })).toBe('nothing');
    expect(rootGate(base)).toBe('app');
  });

  it('first install, then sign-in in the same run: holds the member app until decided', () => {
    expect(rootGate({ ...base, member: false, firstRunDecided: false })).toBe('app');
    expect(rootGate({ ...base, member: true, firstRunDecided: false })).toBe('nothing');
    expect(rootGate({ ...base, member: true, firstRunDecided: true })).toBe('app');
  });

  it('slow path: StartupWait after 3 s, only with the redesign', () => {
    expect(rootGate({ ...base, firstRunDecided: false, slow: true })).toBe('startup-wait');
    expect(rootGate({ ...base, firstRunDecided: false, slow: true, redesign: false })).toBe(
      'nothing',
    );
  });

  it('a deep link cold start does not wait for first run, but waits to know the link', () => {
    expect(rootGate({ ...base, firstRunDecided: false, deepLink: true })).toBe('app');
    expect(rootGate({ ...base, linkKnown: false })).toBe('nothing');
  });
});

describe('isDeepLink', () => {
  it('the start of the app is not a deep link', () => {
    for (const url of [
      null,
      undefined,
      '',
      'twring://',
      'twring:///',
      'exp+twring://expo-development-client/?url=x',
    ])
      expect(isDeepLink(url)).toBe(false);
  });

  it('a screen link is', () => {
    expect(isDeepLink('twring://incoming/abc')).toBe(true);
    expect(isDeepLink('twring:///call?x=1')).toBe(true);
    expect(isDeepLink('https://twring.com/pair?c=1')).toBe(true);
    expect(isDeepLink('https://twring.com/')).toBe(false);
  });
});
