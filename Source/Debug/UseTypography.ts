import { useCallback, useEffect, useRef, useState } from 'react';
import { families, loadFont, weights } from './Fonts.ts';
import { createTypographyTokens } from './TypographyTokens.ts';
import type { RoleSettings, Selection } from './TypographyTokens.ts';

const storageKey = 'disketaa:design-playground:typography:v1';

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function between(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function validRole(value: unknown): value is RoleSettings {
  return (
    record(value) &&
    typeof value.family === 'string' &&
    typeof value.weight === 'number' &&
    (value.family === 'Site default'
      ? [0, 400, 700].includes(value.weight)
      : families.includes(value.family) && weights(value.family).includes(value.weight)) &&
    between(value.scale, 0.5, 1.5) &&
    between(value.tracking, -0.1, 0.1) &&
    between(value.leading, 0.5, 1.5)
  );
}

function saved(): Selection | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return record(value) && validRole(value.heading) && validRole(value.body)
      ? { heading: value.heading, body: value.body }
      : null;
  } catch {
    return null;
  }
}

function persist(value: Selection | null) {
  try {
    if (value) localStorage.setItem(storageKey, JSON.stringify(value));
    else localStorage.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}

export function useTypography() {
  const tokens = useRef<ReturnType<typeof createTypographyTokens> | null>(null);
  const request = useRef(0);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [status, setStatus] = useState('Site defaults');
  const choose = useCallback((next: Selection) => {
    const view = tokens.current;
    if (!view || !validRole(next.heading) || !validRole(next.body)) return;
    const revision = ++request.current;
    setSelection(next);
    setStatus('Loading fonts…');
    void Promise.all(
      [next.heading, next.body]
        .filter((role) => role.family !== 'Site default')
        .map((role) => loadFont(role.family, role.weight)),
    )
      .then(() => {
        if (revision !== request.current) return;
        view.apply(next);
        setStatus(persist(next) ? 'Applied' : 'Applied · storage unavailable');
      })
      .catch(() => {
        if (revision === request.current)
          setStatus('Font unavailable · last preview retained. Select again to retry.');
      });
  }, []);
  const reset = useCallback(() => {
    ++request.current;
    tokens.current?.reset();
    setSelection(null);
    setStatus(persist(null) ? 'Site defaults' : 'Site defaults · storage unavailable');
  }, []);
  useEffect(() => {
    const view = createTypographyTokens();
    tokens.current = view;
    const previous = saved();
    if (previous) choose(previous);
    return () => {
      ++request.current;
      view.reset();
      tokens.current = null;
    };
  }, [choose]);
  async function copy(format: 'css' | 'json') {
    const view = tokens.current;
    if (!selection || !view) {
      setStatus('Choose a configuration first');
      return;
    }
    const revision = request.current;
    try {
      await navigator.clipboard.writeText(
        format === 'css' ? view.css(selection) : JSON.stringify(selection, null, 2),
      );
      if (revision === request.current) setStatus(format === 'css' ? 'CSS copied' : 'JSON copied');
    } catch {
      if (revision === request.current) setStatus('Clipboard unavailable');
    }
  }
  return { selection, status, choose, reset, copy };
}
