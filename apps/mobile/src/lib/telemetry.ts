import * as Updates from 'expo-updates';

export type TelemetryEnvironment = 'preview' | 'production';

const TELEMETRY_CHANNELS: readonly string[] = ['preview', 'production'];

export function getTelemetryEnvironment(): TelemetryEnvironment | null {
  if (__DEV__ || !Updates.isEnabled) return null;

  const { channel } = Updates;
  if (!channel || !TELEMETRY_CHANNELS.includes(channel)) return null;

  return channel as TelemetryEnvironment;
}
