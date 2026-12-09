/**
 * Friendly labels for wearable / health-hub source names shown in the UI.
 * Persist the raw `source_device` from HealthKit / hubs; apply brand sugar only when rendering.
 * Kept in sync with `lib/sleep/deviceDisplayNames.ts` in the app.
 */

/** Exact stored / HealthKit `sourceName` → display label. */
export const SOURCE_DEVICE_DISPLAY_OVERRIDES: Record<string, string> = {
  'Garmin Connect': 'Garmin',
  Connect: 'Garmin',
};

/**
 * Android Health Connect package `dataOrigin` → display label.
 */
export const HEALTH_CONNECT_ORIGIN_DISPLAY_NAMES: Record<string, string> = {
  'com.whoop.android': 'Whoop',
  'com.garmin.android.apps.connectmobile': 'Garmin',
  'com.samsung.health': 'Samsung Health',
  'com.google.android.apps.fitness': 'Google Fit',
  'com.fitbit.FitbitMobile': 'Fitbit',
  'com.ouraring.oura': 'Oura',
};

function guessLabelFromPackageId(dataOrigin: string): string | undefined {
  const segment = dataOrigin
    .split('.')
    .find((part) => part.length > 2 && !['com', 'android', 'apps'].includes(part));
  if (!segment) return undefined;
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}

/** Map a stored or raw source name for display only — do not use before writing to the DB. */
export function formatSourceDeviceName(name: string | null | undefined): string {
  const trimmed = name?.trim();
  if (!trimmed) return '';
  if (trimmed === 'Unknown') return 'Unknown';
  if (trimmed === 'Custom') return 'Manual';
  if (SOURCE_DEVICE_DISPLAY_OVERRIDES[trimmed]) {
    return SOURCE_DEVICE_DISPLAY_OVERRIDES[trimmed];
  }
  if (HEALTH_CONNECT_ORIGIN_DISPLAY_NAMES[trimmed]) {
    return HEALTH_CONNECT_ORIGIN_DISPLAY_NAMES[trimmed];
  }
  if (trimmed.includes('.')) {
    const guessed = guessLabelFromPackageId(trimmed);
    if (guessed) return SOURCE_DEVICE_DISPLAY_OVERRIDES[guessed] ?? guessed;
  }
  return trimmed;
}
