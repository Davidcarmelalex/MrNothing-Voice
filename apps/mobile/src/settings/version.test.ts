import { describe, expect, it } from 'vitest';

import { versionAndBuild } from './version';

describe('versionAndBuild', () => {
  it('shows the version and the build number', () => {
    expect(versionAndBuild('0.1.0', '61')).toBe('0.1.0 (61)');
    expect(versionAndBuild('0.1.0', 61)).toBe('0.1.0 (61)');
  });

  it('shows the version alone when the platform reports no build', () => {
    expect(versionAndBuild('0.1.0', undefined)).toBe('0.1.0');
    expect(versionAndBuild('0.1.0', '')).toBe('0.1.0');
  });

  it('says unknown when there is no version', () => {
    expect(versionAndBuild(undefined, undefined)).toBe('unknown');
  });
});
