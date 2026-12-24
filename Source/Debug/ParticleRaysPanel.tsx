import { useSyncExternalStore } from 'react';
import { Metric } from './Metric.tsx';
import {
  defaultParticleRaysSettings,
  getParticleRaysSettings,
  getServerParticleRaysSettings,
  subscribeParticleRaysSettings,
  updateParticleRaysSettings,
} from '../Components/ParticleRaysStore.ts';
import { rayControls } from './UseParticleRays.ts';
function RaysMetric({ control, value }: { control: (typeof rayControls)[number]; value: number }) {
  const { key, label, min, max, step } = control;
  function change(next: number) {
    updateParticleRaysSettings({ ...getParticleRaysSettings(), [key]: next });
  }
  return (
    <Metric
      label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      description={key === 'area' ? String(Math.round(value * 100)) + '%' : String(value)}
      onChange={change}
    />
  );
}
export function ParticleRaysPanel() {
  const settings = useSyncExternalStore(
    subscribeParticleRaysSettings,
    getParticleRaysSettings,
    getServerParticleRaysSettings,
  );
  function reset() {
    updateParticleRaysSettings({ ...defaultParticleRaysSettings });
  }
  function copy() {
    void navigator.clipboard.writeText(JSON.stringify(settings, null, 2));
  }
  return (
    <div className="debug-playground-controls">
      <fieldset className="debug-playground-role">
        <legend>Contact / Particle Rays</legend>
        {rayControls.map((control) => (
          <RaysMetric key={control.key} control={control} value={settings[control.key]} />
        ))}
        <div className="debug-playground-actions">
          <button type="button" onClick={reset}>
            Reset
          </button>
          <button type="button" onClick={copy}>
            Copy settings
          </button>
        </div>
      </fieldset>
    </div>
  );
}
