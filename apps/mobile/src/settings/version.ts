/** "0.1.0 (61)": the version, and the build number when the platform reports one. */
export function versionAndBuild(version: string | undefined, build: string | number | undefined) {
  const name = version ?? 'unknown';
  return build === undefined || build === '' ? name : `${name} (${build})`;
}
