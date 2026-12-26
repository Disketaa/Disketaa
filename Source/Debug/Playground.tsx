import { useUnorthodoxPalette } from './UseUnorthodoxPalette.ts';
import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { families, weights } from './Fonts.ts';
import { colorTokens } from './ColorTokens.ts';
import type { ColorToken } from './ColorTokens.ts';
import { defaultRole } from './TypographyTokens.ts';
import type { RoleSettings } from './TypographyTokens.ts';
import { useColors } from './UseColors.ts';
import { useTypography } from './UseTypography.ts';
import { Metric } from './Metric.tsx';
import { PixelScannerPanel } from './PixelScannerPanel.tsx';
import { usePixelScannerDebug } from './UsePixelScanner.ts';
import { UnorthodoxPreview, UnorthodoxControl } from './UnorthodoxCase.tsx';
import './Playground.css';
import { usePlaygroundDrag } from './UsePlaygroundDrag.ts';
import { ParticleRaysPanel } from './ParticleRaysPanel.tsx';
import { useParticleRaysDebug } from './UseParticleRays.ts';
import { ContactArtPanel } from './ContactArt.tsx';

const ORIGINAL_WEIGHTS = [0, ...weights('Onest')];
const PIXEL_ORIGINAL_WEIGHTS = [0, 400];

type RoleEditorProps = {
  label: string;
  availableFamilies: readonly string[];
  showLeading?: boolean;
  role: RoleSettings;
  onChange: (role: RoleSettings) => void;
};

function RoleEditor({
  label,
  role,
  onChange,
  availableFamilies,
  showLeading = true,
}: RoleEditorProps) {
  function changeFamily(event: ChangeEvent<HTMLSelectElement>) {
    const family = event.currentTarget.value;
    if (family === 'Site default') {
      onChange({ ...role, family, weight: 0 });
      return;
    }
    const availableWeights = weights(family);
    const targetWeight =
      role.weight || (label === 'Heading' ? 800 : label === 'Wordmark' ? 900 : 400);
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
            {availableFamilies.map((family) => (
              <option key={family} value={family}>
                {family}
              </option>
            ))}
          </select>
        </label>
        <label>
          Weight
          <select value={role.weight} onChange={changeWeight}>
            {(role.family === 'Site default'
              ? label === 'Body'
                ? PIXEL_ORIGINAL_WEIGHTS
                : ORIGINAL_WEIGHTS
              : weights(role.family)
            ).map((weight) => (
              <option key={weight} value={weight}>
                {weight === 0 ? 'Original' : weight}
              </option>
            ))}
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
      {showLeading && (
        <Metric
          label="Line height"
          min={0.5}
          max={1.5}
          step={0.05}
          value={role.leading}
          description={leadingDescription}
          onChange={changeLeading}
        />
      )}
    </fieldset>
  );
}

function Typography() {
  const { selection, status, choose, reset, copy } = useTypography();
  const editor = selection ?? { heading: defaultRole, body: defaultRole, wordmark: defaultRole };

  function changeHeading(heading: RoleSettings) {
    choose({ ...editor, heading });
  }

  function changeBody(body: RoleSettings) {
    choose({ ...editor, body });
  }

  function changeWordmark(wordmark: RoleSettings) {
    choose({ ...editor, wordmark });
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
        <span>Site typography / Local fonts</span>
      </div>
      <div className="debug-playground-roles">
        <RoleEditor
          label="Heading"
          role={editor.heading}
          onChange={changeHeading}
          availableFamilies={families}
        />
        <RoleEditor
          label="Body"
          role={editor.body}
          onChange={changeBody}
          availableFamilies={families}
        />
        <RoleEditor
          label="Wordmark"
          role={editor.wordmark}
          onChange={changeWordmark}
          availableFamilies={families}
          showLeading={false}
        />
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

type ColorEditorProps = {
  token: (typeof colorTokens)[number];
  value: string;
  onChange: (token: ColorToken, value: string) => void;
  onCopy: (value: string) => Promise<void>;
};

function ColorEditor({ token, value, onChange, onCopy }: ColorEditorProps) {
  function change(event: ChangeEvent<HTMLInputElement>) {
    onChange(token.name, event.currentTarget.value);
  }

  function copy() {
    void onCopy(value);
  }

  return (
    <fieldset className="debug-playground-role">
      <legend>
        {token.label} / {token.name}
      </legend>
      <div className="debug-playground-actions">
        <input type="color" value={value} aria-label={`${token.label} color`} onChange={change} />
        <output>{value}</output>
        <button type="button" aria-label={`Copy ${token.label}`} onClick={copy}>
          Copy
        </button>
      </div>
    </fieldset>
  );
}

function Colors() {
  const { selection, values, status, choose, reset, copy, copyValue } = useColors();
  const hasSelection = Object.keys(selection).length > 0;

  function copyCss() {
    void copy('css');
  }

  function copyJson() {
    void copy('json');
  }

  if (!values) return <div className="debug-playground-controls">Loading colors…</div>;

  return (
    <div className="debug-playground-controls">
      <div className="debug-playground-presets">
        <span>Site colors / Semantic tokens</span>
      </div>
      <div className="debug-playground-roles">
        {colorTokens.map((token) => (
          <ColorEditor
            key={token.name}
            token={token}
            value={values[token.name]}
            onChange={choose}
            onCopy={copyValue}
          />
        ))}
      </div>
      <div className="debug-playground-actions">
        <button type="button" onClick={reset}>
          Reset
        </button>
        <button type="button" disabled={!hasSelection} onClick={copyCss}>
          Copy CSS
        </button>
        <button type="button" disabled={!hasSelection} onClick={copyJson}>
          Copy JSON
        </button>
        <span className="debug-playground-status" role="status" aria-live="polite">
          {status}
        </span>
      </div>
    </div>
  );
}

const designTools = [
  { id: 'typography', label: 'Typography', Component: Typography },
  { id: 'colors', label: 'Colors', Component: Colors },
  { id: 'pixel-scanner', label: 'Pixel Scanner', Component: PixelScannerPanel },
  { id: 'particle-rays', label: 'Particle Rays', Component: ParticleRaysPanel },
  { id: 'contact-art', label: 'Contact Art', Component: ContactArtPanel },
];

export function Playground() {
  usePixelScannerDebug();
  const experiment = useUnorthodoxPalette();
  const drag = usePlaygroundDrag();
  useParticleRaysDebug();
  const [expanded, setExpanded] = useState(false);
  const [toolId, setToolId] = useState(
    location.hash === '#unorthodox' ? 'unorthodox' : 'typography',
  );
  const activeTool = designTools.find((tool) => tool.id === toolId);

  function toggle() {
    setExpanded((open) => !open);
  }

  function changeTool(event: ChangeEvent<HTMLSelectElement>) {
    setToolId(event.currentTarget.value);
  }

  return (
    <aside ref={drag.panel} className="debug-playground" aria-label="Design Playground">
      <UnorthodoxPreview color={experiment.color} />
      <header className="debug-playground-header">
        <span
          className="debug-playground-drag"
          role="button"
          tabIndex={0}
          title="Drag or double-click to reset position"
          aria-label="Move Design Playground"
          onPointerDown={drag.start}
          onPointerMove={drag.move}
          onPointerUp={drag.end}
          onPointerCancel={drag.end}
          onLostPointerCapture={drag.end}
          onDoubleClick={drag.reset}
          onKeyDown={drag.keyboard}
        >
          Design Playground / DEV ⠿
        </span>
        <select aria-label="Design tool" value={toolId} onChange={changeTool}>
          <option value="unorthodox">Unorthodox / Background</option>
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
        {toolId === 'unorthodox' && <UnorthodoxControl {...experiment} />}
        {activeTool?.Component && <activeTool.Component />}
      </div>
    </aside>
  );
}
