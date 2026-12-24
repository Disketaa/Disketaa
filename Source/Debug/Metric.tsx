import type { ChangeEvent } from 'react';

export type MetricProps = {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  description: string;
  onChange: (value: number) => void;
};

export function Metric({ label, min, max, step, value, description, onChange }: MetricProps) {
  function change(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.currentTarget.valueAsNumber);
  }

  return (
    <label className="debug-playground-metric">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={change} />
      <output>{description}</output>
    </label>
  );
}
