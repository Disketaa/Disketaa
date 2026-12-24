export const pixelSizes = [1, 2, 4, 8, 16, 32] as const;

export type PixelSize = (typeof pixelSizes)[number];
export type ScanDirection = 'vertical' | 'horizontal' | 'diagonal';
export type ClickEffect = 'none' | 'ping';

export type PixelScannerProps = {
  color1: string;
  color2: string;
  color3: string;
  glow: number;
  mouseInteraction: boolean;
  clickEffect: ClickEffect;
  intro: boolean;
  dpr: number;
  grain: boolean;
  speed: number;
  sweepSpeed: number;
  bandDensity: number;
  scanDirection: ScanDirection;
  pixelSize: PixelSize;
};

export type PixelScannerSettings = {
  opacity: number;
  paused: boolean;
  props: PixelScannerProps;
};

export const defaultPixelScannerSettings: PixelScannerSettings = {
  opacity: 0.12,
  paused: false,
  props: {
    color3: 'var(--color-media-placeholder)',
    glow: 0,
    mouseInteraction: false,
    clickEffect: 'none',
    intro: false,
    dpr: 1.5,
    grain: false,
    color1: 'var(--color-surface-subtle)',
    color2: 'var(--color-divider)',
    speed: 0.1,
    sweepSpeed: 0.06,
    bandDensity: 12,
    scanDirection: 'vertical',
    pixelSize: 4,
  },
};

let currentSettings = defaultPixelScannerSettings;
const listeners = new Set<() => void>();

export function getPixelScannerSettings(): PixelScannerSettings {
  return currentSettings;
}

export function getServerPixelScannerSettings(): PixelScannerSettings {
  return defaultPixelScannerSettings;
}

export function subscribePixelScannerSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updatePixelScannerSettings(settings: PixelScannerSettings): void {
  currentSettings = settings;
  for (const listener of listeners) listener();
}

export function updatePixelScannerProps(patch: Partial<PixelScannerProps>): void {
  updatePixelScannerSettings({
    ...currentSettings,
    props: { ...currentSettings.props, ...patch },
  });
}

export function setPixelScannerOpacity(opacity: number): void {
  updatePixelScannerSettings({
    ...currentSettings,
    opacity: Math.min(1, Math.max(0, opacity)),
  });
}

export function setPixelScannerPaused(paused: boolean): void {
  updatePixelScannerSettings({ ...currentSettings, paused });
}

export function resetPixelScannerSettings(): void {
  updatePixelScannerSettings({
    ...defaultPixelScannerSettings,
    props: { ...defaultPixelScannerSettings.props },
  });
}

export function isPixelSize(value: unknown): value is PixelSize {
  return typeof value === 'number' && (pixelSizes as readonly number[]).includes(value);
}

export function isScanDirection(value: unknown): value is ScanDirection {
  return value === 'vertical' || value === 'horizontal' || value === 'diagonal';
}
