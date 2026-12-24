import {
  defaultPixelScannerSettings,
  isPixelSize,
  isScanDirection,
} from '../Components/PixelScannerStore.ts';
import type { PixelScannerProps, PixelScannerSettings } from '../Components/PixelScannerStore.ts';
import { colorTokens, normalizeColor, resolveColor } from './ColorTokens.ts';

const legacyStorageKey = 'disketaa:design-playground:pixel-scanner:v1';
const previousStorageKeys = [
  'disketaa:design-playground:pixel-scanner:v4',
  'disketaa:design-playground:pixel-scanner:v3',
  'disketaa:design-playground:pixel-scanner:v2',
];
const storageKey = 'disketaa:design-playground:pixel-scanner:v5';

export type PersistedPixelScannerState = PixelScannerSettings & {
  version: 1;
  defaults?: PixelScannerSettings;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validColor(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    normalizeColor(value);
    return true;
  } catch {
    const token = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value)?.[1];
    return (
      token === '--color-surface-subtle' ||
      (token ? colorTokens.some((item) => item.name === token) : false)
    );
  }
}

function finiteNumber(value: unknown, min = -Infinity): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min;
}

function validProps(value: unknown): value is PixelScannerProps {
  if (!record(value)) return false;
  return (
    validColor(value.color1) &&
    validColor(value.color2) &&
    validColor(value.color3) &&
    finiteNumber(value.glow, 0) &&
    typeof value.mouseInteraction === 'boolean' &&
    (value.clickEffect === 'none' || value.clickEffect === 'ping') &&
    typeof value.intro === 'boolean' &&
    finiteNumber(value.dpr, 0.1) &&
    value.dpr <= 2 &&
    typeof value.grain === 'boolean' &&
    finiteNumber(value.speed, 0) &&
    finiteNumber(value.sweepSpeed, 0) &&
    finiteNumber(value.bandDensity, 0.5) &&
    isScanDirection(value.scanDirection) &&
    isPixelSize(value.pixelSize)
  );
}

function validSettings(value: unknown): value is PixelScannerSettings {
  if (!record(value) || !validProps(value.props)) return false;
  return finiteNumber(value.opacity, 0) && value.opacity <= 1 && typeof value.paused === 'boolean';
}

export function validState(value: unknown): value is PersistedPixelScannerState {
  if (!record(value) || value.version !== 1) return false;
  const defaults = value.defaults;
  return validSettings(value) && (defaults === undefined || validSettings(defaults));
}

function rebase<T extends object>(saved: T, previous: T, current: T): T {
  const merged = { ...saved };
  for (const key of Object.keys(current) as (keyof T)[]) {
    if (!Object.is(previous[key], current[key])) merged[key] = current[key];
  }
  return merged;
}

export function defaultSettings(): PixelScannerSettings {
  return {
    ...defaultPixelScannerSettings,
    props: { ...defaultPixelScannerSettings.props },
  };
}

export function loadState(): PixelScannerSettings {
  if (typeof window === 'undefined') return defaultSettings();
  try {
    const raw = localStorage.getItem(storageKey);
    const previous = raw === null;
    const previousRaw = previous
      ? (previousStorageKeys
          .map((key) => localStorage.getItem(key))
          .find((value) => value !== null) ?? null)
      : null;
    const legacy = previous && previousRaw === null;
    const source = raw ?? previousRaw ?? localStorage.getItem(legacyStorageKey);
    if (!source) return defaultSettings();
    const parsed: unknown = JSON.parse(source);
    if (!validState(parsed)) return defaultSettings();
    if (parsed.defaults) {
      // Code changes win only for fields whose defaults actually changed.
      const current = defaultSettings();
      return {
        opacity: parsed.defaults.opacity === current.opacity ? parsed.opacity : current.opacity,
        paused: parsed.defaults.paused === current.paused ? parsed.paused : current.paused,
        props: rebase(parsed.props, parsed.defaults.props, current.props),
      };
    }
    if (previous) {
      // Update the approved main color once; migrate old motion settings only from v1.
      const defaults = defaultSettings();
      return {
        opacity: legacy ? defaults.opacity : parsed.opacity,
        paused: parsed.paused,
        props: {
          ...parsed.props,
          color1: defaults.props.color1,
          color2: defaults.props.color2,
          color3: defaults.props.color3,
          ...(legacy
            ? {
                speed: defaults.props.speed,
                sweepSpeed: defaults.props.sweepSpeed,
                bandDensity: defaults.props.bandDensity,
              }
            : {}),
        },
      };
    }
    return { opacity: parsed.opacity, paused: parsed.paused, props: { ...parsed.props } };
  } catch {
    return defaultSettings();
  }
}

export function persistState(settings: PixelScannerSettings): void {
  if (typeof window === 'undefined') return;
  try {
    const persisted: PersistedPixelScannerState = {
      ...settings,
      version: 1,
      defaults: defaultSettings(),
    };
    localStorage.setItem(storageKey, JSON.stringify(persisted));
  } catch {
    // Debug persistence is optional when storage is unavailable.
  }
}

export function resolveScannerColor(value: string): string {
  const token = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value)?.[1];
  if (token) return resolveColor(getComputedStyle(document.documentElement), token);
  return normalizeColor(value);
}

export function configuration(settings: PixelScannerSettings): PixelScannerSettings {
  return {
    ...settings,
    props: {
      ...settings.props,
      color1: resolveScannerColor(settings.props.color1),
      color2: resolveScannerColor(settings.props.color2),
      color3: resolveScannerColor(settings.props.color3),
    },
  };
}
