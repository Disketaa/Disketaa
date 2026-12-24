import { useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  isPixelSize,
  isScanDirection,
  pixelSizes,
  resetPixelScannerSettings,
  setPixelScannerOpacity,
  setPixelScannerPaused,
  updatePixelScannerProps,
} from '../Components/PixelScannerStore.ts';
import type { ClickEffect, ScanDirection } from '../Components/PixelScannerStore.ts';
import { Metric } from './Metric.tsx';
import { configuration, resolveScannerColor } from './PixelScannerState.ts';
import { usePixelScanner } from './UsePixelScanner.ts';

const directions: readonly ScanDirection[] = ['vertical', 'horizontal', 'diagonal'];
const clickEffects: readonly ClickEffect[] = ['none', 'ping'];
const dprValues = [1, 1.5, 2] as const;
const booleanValues = ['false', 'true'] as const;
const pixelSizeOptions = pixelSizes.map(String);
const dprOptions = dprValues.map(String);

function ColorControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const color = resolveScannerColor(value);

  function change(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.currentTarget.value);
  }

  return (
    <label className="debug-playground-metric">
      <span>{label}</span>
      <input type="color" value={color} onChange={change} />
      <output>{color}</output>
    </label>
  );
}

function SelectControl({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  function change(event: ChangeEvent<HTMLSelectElement>) {
    onChange(event.currentTarget.value);
  }

  return (
    <label className="debug-playground-metric">
      <span>{label}</span>
      <select value={value} onChange={change}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <output>{value}</output>
    </label>
  );
}

export function PixelScannerPanel() {
  const settings = usePixelScanner();
  const [status, setStatus] = useState('Pixel Scanner');
  const { props } = settings;

  function changePixelSize(value: string) {
    const pixelSize = Number(value);
    if (isPixelSize(pixelSize)) updatePixelScannerProps({ pixelSize });
  }

  function changeDirection(value: string) {
    if (isScanDirection(value)) updatePixelScannerProps({ scanDirection: value });
  }

  function changeClickEffect(value: string) {
    if (value === 'none' || value === 'ping') updatePixelScannerProps({ clickEffect: value });
  }

  function changeDpr(value: string) {
    const dpr = Number(value);
    if (dpr === 1 || dpr === 1.5 || dpr === 2) updatePixelScannerProps({ dpr });
  }

  function changePrimaryColor(color1: string) {
    updatePixelScannerProps({ color1 });
  }

  function changeAccentColor(color2: string) {
    updatePixelScannerProps({ color2 });
  }

  function changeHighlightColor(color3: string) {
    updatePixelScannerProps({ color3 });
  }

  function changeSpeed(speed: number) {
    updatePixelScannerProps({ speed });
  }

  function changeSweepSpeed(sweepSpeed: number) {
    updatePixelScannerProps({ sweepSpeed });
  }

  function changeBandDensity(bandDensity: number) {
    updatePixelScannerProps({ bandDensity });
  }

  function changeGlow(glow: number) {
    updatePixelScannerProps({ glow });
  }

  function changeGrain(value: string) {
    updatePixelScannerProps({ grain: value === 'true' });
  }

  function changeMouseInteraction(value: string) {
    updatePixelScannerProps({ mouseInteraction: value === 'true' });
  }

  function changeIntro(value: string) {
    updatePixelScannerProps({ intro: value === 'true' });
  }

  function togglePaused() {
    setPixelScannerPaused(!settings.paused);
  }

  function reset() {
    resetPixelScannerSettings();
    setStatus('Defaults restored');
  }

  async function copyConfiguration() {
    try {
      const value = configuration(settings);
      await navigator.clipboard.writeText(JSON.stringify(value, null, 2));
      setStatus('Configuration copied');
    } catch {
      setStatus('Clipboard unavailable');
    }
  }

  function copy() {
    void copyConfiguration();
  }

  return (
    <div className="debug-playground-controls">
      <div className="debug-playground-presets">
        <span>Pixel Scanner / DEV only</span>
        <a href="https://reactbits.dev/backgrounds/scanner" target="_blank" rel="noreferrer">
          React Bits
        </a>
      </div>
      <div className="debug-playground-actions">
        <button type="button" onClick={togglePaused}>
          {settings.paused ? 'Resume' : 'Pause'}
        </button>
        <button type="button" onClick={reset}>
          Reset
        </button>
        <button type="button" onClick={copy}>
          Copy JSON
        </button>
        <span className="debug-playground-status" role="status" aria-live="polite">
          {status}
        </span>
      </div>
      <Metric
        label="Opacity"
        min={0}
        max={1}
        step={0.05}
        value={settings.opacity}
        description={String(Math.round(settings.opacity * 100)) + '%'}
        onChange={setPixelScannerOpacity}
      />
      <SelectControl
        label="Pixel size"
        value={String(props.pixelSize)}
        options={pixelSizeOptions}
        onChange={changePixelSize}
      />
      <ColorControl label="Primary color" value={props.color1} onChange={changePrimaryColor} />
      <ColorControl label="Accent color" value={props.color2} onChange={changeAccentColor} />
      <ColorControl label="Highlight color" value={props.color3} onChange={changeHighlightColor} />
      <Metric
        label="Speed"
        min={0}
        max={2}
        step={0.05}
        value={props.speed}
        description={String(props.speed)}
        onChange={changeSpeed}
      />
      <Metric
        label="Sweep speed"
        min={0}
        max={2}
        step={0.05}
        value={props.sweepSpeed}
        description={String(props.sweepSpeed)}
        onChange={changeSweepSpeed}
      />
      <Metric
        label="Band density"
        min={1}
        max={40}
        step={1}
        value={props.bandDensity}
        description={String(props.bandDensity)}
        onChange={changeBandDensity}
      />
      <Metric
        label="Glow"
        min={0}
        max={1}
        step={0.05}
        value={props.glow}
        description={String(props.glow)}
        onChange={changeGlow}
      />
      <SelectControl
        label="Direction"
        value={props.scanDirection}
        options={directions}
        onChange={changeDirection}
      />
      <SelectControl
        label="DPR"
        value={String(props.dpr)}
        options={dprOptions}
        onChange={changeDpr}
      />
      <SelectControl
        label="Click effect"
        value={props.clickEffect}
        options={clickEffects}
        onChange={changeClickEffect}
      />
      <SelectControl
        label="Grain"
        value={String(props.grain)}
        options={booleanValues}
        onChange={changeGrain}
      />
      <SelectControl
        label="Mouse interaction"
        value={String(props.mouseInteraction)}
        options={booleanValues}
        onChange={changeMouseInteraction}
      />
      <SelectControl
        label="Intro"
        value={String(props.intro)}
        options={booleanValues}
        onChange={changeIntro}
      />
    </div>
  );
}
