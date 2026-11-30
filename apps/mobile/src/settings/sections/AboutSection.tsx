import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import type { ErrorCopy } from '@/api';
import { ErrorNotice } from '@/components/ErrorNotice';
import { SettingsGroup, SettingsRow } from '@/components/SettingsGroup';
import { PRIVACY_POLICY_URL, TERMS_URL } from '@/privacy/policy-sections';

import { rowDivider, type SettingsGroupSpec } from '../groups';
import { openLegal } from '../open-legal';
import { versionAndBuild } from '../version';

/** The running build: the version, plus the build number each platform reports at run time. */
function currentVersion(): string {
  const platform = Constants.platform;
  const build = platform?.ios?.buildNumber ?? platform?.android?.versionCode;
  return versionAndBuild(Constants.expoConfig?.version, build);
}

/** Version and build, the legal pages and the open-source licences. */
export function AboutSection({ group }: { group: SettingsGroupSpec }) {
  // The failure belongs to the row that was tapped, and goes when the screen is left.
  const [notice, setNotice] = useState<{ row: 'terms' | 'privacy-policy'; error: ErrorCopy }>();
  useFocusEffect(useCallback(() => () => setNotice(undefined), []));

  // Only the latest tap may show its result: a slow failure from an earlier tap is dropped.
  const latest = useRef(0);

  async function open(row: 'terms' | 'privacy-policy', url: string) {
    const attempt = ++latest.current;
    setNotice(undefined);
    const failed = await openLegal(url);
    if (attempt !== latest.current) return;
    setNotice(
      failed === undefined ? undefined : { row, error: { message: failed, retryable: false } },
    );
  }

  return (
    <SettingsGroup title={group.title}>
      <SettingsRow label="Version and build" value={currentVersion()} mono />
      <SettingsRow
        label="Terms"
        accessibilityHint="Opens the terms in your browser"
        onPress={() => void open('terms', TERMS_URL)}
      />
      {notice?.row === 'terms' && <ErrorNotice error={notice.error} />}
      <SettingsRow
        label="Privacy policy"
        accessibilityHint="Opens the policy in your browser"
        onPress={() => void open('privacy-policy', PRIVACY_POLICY_URL)}
      />
      {notice?.row === 'privacy-policy' && <ErrorNotice error={notice.error} />}
      <SettingsRow
        label="Open-source licences"
        onPress={() => router.push('/settings/licences')}
        divider={rowDivider(group.rows, 'licences')}
      />
    </SettingsGroup>
  );
}
