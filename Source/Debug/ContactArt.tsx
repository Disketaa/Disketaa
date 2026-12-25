import { useSyncExternalStore } from 'react';
import { ContactArt as Art } from '../Components/ContactArt.tsx';
import { contactArtDefaults as defaults } from '../Content/ContactArtSettings.ts';
import { Metric } from './Metric.tsx';
const controls = [
  { key: 'contrast', label: 'Contrast', min: 50, max: 250, step: 5 },
  { key: 'brightness', label: 'Brightness', min: -0.5, max: 0.5, step: 0.05 },
  { key: 'threshold', label: 'Threshold', min: 0.1, max: 0.9, step: 0.05 },
  { key: 'dither', label: 'Dither', min: 0, max: 3, step: 0.1 },
  { key: 'height', label: 'Height / art width %', min: 2, max: 80, step: 1 },
  { key: 'x', label: 'Position X', min: 0, max: 1, step: 0.05 },
  { key: 'y', label: 'Position Y', min: 0, max: 1, step: 0.05 },
  { key: 'zoom', label: 'Zoom', min: 1, max: 3, step: 0.05 },
] as const;
const storageKey = 'disketaa:contact-art-v4';
let settings = { ...defaults };
try {
  const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
  if (saved && typeof saved === 'object')
    for (const { key, min, max } of controls) {
      const value = (saved as Record<string, unknown>)[key];
      if (typeof value === 'number' && Number.isFinite(value))
        settings[key] = Math.min(max, Math.max(min, value));
    }
} catch {
  /* Defaults when storage is unavailable. */
}
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function getSettings() {
  return settings;
}
function update(next: typeof defaults) {
  settings = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    /* Storage is optional. */
  }
  listeners.forEach((listener) => {
    listener();
  });
}
function useSettings() {
  return useSyncExternalStore(subscribe, getSettings, getSettings);
}
function ArtMetric({ control, value }: { control: (typeof controls)[number]; value: number }) {
  const { key, label, min, max, step } = control;
  function change(next: number) {
    update({ ...getSettings(), [key]: next });
  }
  return (
    <Metric
      label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      description={String(value)}
      onChange={change}
    />
  );
}
export function ContactArtPanel() {
  const current = useSettings();
  function reset() {
    update({ ...defaults });
  }
  function copy() {
    void navigator.clipboard.writeText(JSON.stringify(current, null, 2));
  }
  return (
    <div className="debug-playground-controls">
      <fieldset className="debug-playground-role">
        <legend>Contact / Floppy Village</legend>
        {controls.map((control) => (
          <ArtMetric key={control.key} control={control} value={current[control.key]} />
        ))}
        <div className="debug-playground-actions">
          <button type="button" onClick={reset}>
            Reset
          </button>
          <button type="button" onClick={copy}>
            Copy JSON
          </button>
        </div>
      </fieldset>
    </div>
  );
}
export function ContactArt() {
  return <Art settings={useSettings()} />;
}
