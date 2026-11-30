import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';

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
  const [notice, setNotice] = useState<ErrorCopy | undefined>();

  async function open(url: string) {
    const failed = await openLegal(url);
    setNotice(failed === undefined ? undefined : { message: failed, retryable: false });
  }

  return (
    <SettingsGroup title={group.title}>
      <SettingsRow label="Version and build" value={currentVersion()} mono />
      <SettingsRow
        label="Terms"
        accessibilityHint="Opens the terms in your browser"
        onPress={() => void open(TERMS_URL)}
      />
      <SettingsRow
        label="Privacy policy"
        accessibilityHint="Opens the policy in your browser"
        onPress={() => void open(PRIVACY_POLICY_URL)}
      />
      {notice !== undefined && <ErrorNotice error={notice} />}
      <SettingsRow
        label="Open-source licences"
        onPress={() => router.push('/settings/licences')}
        divider={rowDivider(group.rows, 'licences')}
      />
    </SettingsGroup>
  );
}
