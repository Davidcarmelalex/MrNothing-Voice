/**
 * The redesigned screens (spec 2026-11-29) ship behind this build-time switch: on in staging
 * builds, off in production until the last slice passes. Read once; Metro inlines EXPO_PUBLIC_*
 * only for a static `process.env.EXPO_PUBLIC_X` member access, so keep it written this way.
 */
export function parseRedesign(value: string | undefined): boolean {
  const normalized = value?.trim().toLowerCase();
  return normalized === '1' || normalized === 'true';
}

export const REDESIGN: boolean = parseRedesign(process.env.EXPO_PUBLIC_REDESIGN);
