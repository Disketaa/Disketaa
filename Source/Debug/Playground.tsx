import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { otherFamilies, pixelFamilies, presets, weights } from './Fonts.ts';
import type { RoleSettings, Selection } from './TypographyTokens.ts';
import { useTypography } from './UseTypography.ts';
import './Playground.css';

const defaultRole: RoleSettings = {
  family: 'Site default',
  weight: 0,
  scale: 1,
  tracking: 0,
  leading: 1,
};

const ORIGINAL_WEIGHTS = [0, 400, 700];

function selectionFor(preset: (typeof presets)[number]): Selection {
  return {
    heading: {
      family: preset.heading,
      weight: preset.headingWeight,
      scale: 1,
      tracking: 0,
      leading: 1,
    },
    body: {
      family: preset.body,
      weight: preset.bodyWeight,
      scale: 1,
      tracking: 0,
      leading: 1,
    },
  };
}

function matchesPreset(selection: Selection, preset: (typeof presets)[number]): boolean {
  return (
    selection.heading.family === preset.heading &&
    selection.heading.weight === preset.headingWeight &&
    selection.body.family === preset.body &&
    selection.body.weight === preset.bodyWeight &&
    selection.heading.scale === 1 &&
    selection.heading.tracking === 0 &&
    selection.heading.leading === 1 &&
    selection.body.scale === 1 &&
    selection.body.tracking === 0 &&
    selection.body.leading === 1
  );
}

type MetricProps = {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  description: string;
  onChange: (value: number) => void;
};

function Metric({ label, min, max, step, value, description, onChange }: MetricProps) {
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

type RoleEditorProps = {
  label: string;
  role: RoleSettings;
  onChange: (role: RoleSettings) => void;
};

function RoleEditor({ label, role, onChange }: RoleEditorProps) {
  function changeFamily(event: ChangeEvent<HTMLSelectElement>) {
    const family = event.currentTarget.value;
    if (family === 'Site default') {
      onChange({ ...role, family, weight: 0 });
      return;
    }
    const availableWeights = weights(family);
    const targetWeight = role.weight || (label === 'Heading' ? 700 : 400);
    const weight = availableWeights.reduce(
      (nearest, candidate) =>
        Math.abs(candidate - targetWeight) < Math.abs(nearest - targetWeight) ? candidate : nearest,
      availableWeights[0] ?? 400,
    );
    onChange({ ...role, family, weight });
  }

  function changeWeight(event: ChangeEvent<HTMLSelectElement>) {
    onChange({ ...role, weight: Number(event.currentTarget.value) });
  }

  function changeScale(scale: number) {
    onChange({ ...role, scale });
  }

  function changeTracking(tracking: number) {
    onChange({ ...role, tracking });
  }

  function changeLeading(leading: number) {
    onChange({ ...role, leading });
  }

  const sizeDescription = String(Math.round(role.scale * 100)) + '%';
  const trackingDescription = role.tracking.toFixed(3) + ' em';
  const leadingDescription = String(Math.round(role.leading * 100)) + '%';

  return (
    <fieldset className="debug-playground-role">
      <legend>{label}</legend>
      <div className="debug-playground-role-selects">
        <label>
          Family
          <select value={role.family} onChange={changeFamily}>
            <option value="Site default">Site default</option>
            <optgroup label="Pixel fonts">
              {pixelFamilies.map((family) => (
                <option key={family} value={family}>
                  {family}
                </option>
              ))}
            </optgroup>
            <optgroup label="Other fonts">
              {otherFamilies.map((family) => (
                <option key={family} value={family}>
                  {family}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <label>
          Weight
          <select value={role.weight} onChange={changeWeight}>
            {(role.family === 'Site default' ? ORIGINAL_WEIGHTS : weights(role.family)).map(
              (weight) => (
                <option key={weight} value={weight}>
                  {weight === 0 ? 'Original' : weight}
                </option>
              ),
            )}
          </select>
        </label>
      </div>
      <Metric
        label="Size"
        min={0.5}
        max={1.5}
        step={0.05}
        value={role.scale}
        description={sizeDescription}
        onChange={changeScale}
      />
      <Metric
        label="Tracking"
        min={-0.1}
        max={0.1}
        step={0.005}
        value={role.tracking}
        description={trackingDescription}
        onChange={changeTracking}
      />
      <Metric
        label="Line height"
        min={0.5}
        max={1.5}
        step={0.05}
        value={role.leading}
        description={leadingDescription}
        onChange={changeLeading}
      />
    </fieldset>
  );
}

function Typography() {
  const { selection, status, choose, reset, copy } = useTypography();
  const editor = selection ?? { heading: defaultRole, body: defaultRole };
  const presetIndex = selection
    ? presets.findIndex((preset) => matchesPreset(selection, preset))
    : -1;
  const activePreset = presets[presetIndex]?.name ?? '';

  function choosePreset(index: number) {
    const next = presets[index];
    if (next) choose(selectionFor(next));
  }

  function previous() {
    choosePreset(presetIndex > 0 ? presetIndex - 1 : presets.length - 1);
  }

  function next() {
    choosePreset((presetIndex + 1) % presets.length);
  }

  function selectPreset(event: ChangeEvent<HTMLSelectElement>) {
    const name = event.currentTarget.value;
    if (name) choosePreset(presets.findIndex((preset) => preset.name === name));
  }

  function changeHeading(heading: RoleSettings) {
    choose({ ...editor, heading });
  }

  function changeBody(body: RoleSettings) {
    choose({ ...editor, body });
  }

  function copyCss() {
    void copy('css');
  }

  function copyJson() {
    void copy('json');
  }

  return (
    <div className="debug-playground-controls">
      <div className="debug-playground-presets">
        <button type="button" onClick={previous} aria-label="Previous preset">
          ←
        </button>
        <select aria-label="Typography preset" value={activePreset} onChange={selectPreset}>
          <option value="" disabled>
            {selection ? 'Custom configuration' : 'Original typography — select a preset'}
          </option>
          {presets.map((preset) => (
            <option key={preset.name} value={preset.name}>
              {preset.name} · {preset.heading} / {preset.body}
            </option>
          ))}
        </select>
        <button type="button" onClick={next} aria-label="Next preset">
          →
        </button>
      </div>
      <div className="debug-playground-roles">
        <RoleEditor label="Heading" role={editor.heading} onChange={changeHeading} />
        <RoleEditor label="Body" role={editor.body} onChange={changeBody} />
      </div>
      <div className="debug-playground-actions">
        <button type="button" onClick={reset}>
          Reset
        </button>
        <button type="button" onClick={copyCss} disabled={!selection}>
          Copy CSS
        </button>
        <button type="button" onClick={copyJson} disabled={!selection}>
          Copy JSON
        </button>
        <span className="debug-playground-status" role="status" aria-live="polite">
          {status}
        </span>
      </div>
    </div>
  );
}

const designTools = [{ id: 'typography', label: 'Typography', Component: Typography }];

export function Playground() {
  const [expanded, setExpanded] = useState(false);
  const [toolId, setToolId] = useState('typography');
  const activeTool = designTools.find((tool) => tool.id === toolId);

  function toggle() {
    setExpanded((open) => !open);
  }

  function changeTool(event: ChangeEvent<HTMLSelectElement>) {
    setToolId(event.currentTarget.value);
  }

  return (
    <aside className="debug-playground" aria-label="Design Playground">
      <header className="debug-playground-header">
        <span>Design Playground / DEV</span>
        <select aria-label="Design tool" value={toolId} onChange={changeTool}>
          {designTools.map((tool) => (
            <option key={tool.id} value={tool.id}>
              {tool.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          aria-controls="debug-playground-panel"
        >
          {expanded ? 'Collapse' : 'Expand'}
        </button>
      </header>
      <div id="debug-playground-panel" className="debug-playground-panel" hidden={!expanded}>
        {activeTool && <activeTool.Component />}
      </div>
    </aside>
  );
}
