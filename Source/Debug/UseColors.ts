import { useCallback, useEffect, useRef, useState } from 'react';
import { colorTokens, createColorTokens } from './ColorTokens.ts';
import type { ColorSelection, ColorToken, ColorValues } from './ColorTokens.ts';

const storageKey = 'disketaa:design-playground:colors:v1';
const hexColor = /^#[\da-f]{6}$/i;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function validColorSelection(value: unknown): value is ColorSelection {
  if (!record(value)) return false;
  return Object.entries(value).every(
    ([name, color]) =>
      colorTokens.some((token) => token.name === name) &&
      typeof color === 'string' &&
      hexColor.test(color),
  );
}

function saved(): ColorSelection {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const value: unknown = JSON.parse(raw);
    return validColorSelection(value) ? value : {};
  } catch {
    return {};
  }
}

function persist(selection: ColorSelection): boolean {
  try {
    if (Object.keys(selection).length) localStorage.setItem(storageKey, JSON.stringify(selection));
    else localStorage.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}

export function useColors() {
  const view = useRef<ReturnType<typeof createColorTokens> | null>(null);
  const selectionRef = useRef<ColorSelection>({});
  const [selection, setSelection] = useState<ColorSelection>({});
  const [values, setValues] = useState<ColorValues | null>(null);
  const [status, setStatus] = useState('Site defaults');

  useEffect(() => {
    const controller = createColorTokens();
    view.current = controller;
    const previous = saved();
    selectionRef.current = previous;
    if (Object.keys(previous).length) controller.apply(previous);
    setSelection(previous);
    setValues(controller.values());
    setStatus(Object.keys(previous).length ? 'Applied' : 'Site defaults');
    return () => {
      controller.reset();
      view.current = null;
      selectionRef.current = {};
    };
  }, []);

  const choose = useCallback((token: ColorToken, value: string) => {
    const controller = view.current;
    if (!controller || !hexColor.test(value)) return;
    const next = { ...selectionRef.current, [token]: value.toLowerCase() };
    selectionRef.current = next;
    controller.apply(next);
    setSelection(next);
    setValues(controller.values());
    setStatus(persist(next) ? 'Applied' : 'Applied · storage unavailable');
  }, []);

  const reset = useCallback(() => {
    selectionRef.current = {};
    view.current?.reset();
    setSelection({});
    setValues(view.current?.values() ?? null);
    setStatus(
      view.current && persist({}) ? 'Site defaults' : 'Site defaults · storage unavailable',
    );
  }, []);

  async function write(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(message);
    } catch {
      setStatus('Clipboard unavailable');
    }
  }

  async function copy(format: 'css' | 'json') {
    const controller = view.current;
    if (!controller || !Object.keys(selection).length) {
      setStatus('Choose a color first');
      return;
    }
    await write(
      format === 'css' ? controller.css(selection) : JSON.stringify(selection, null, 2),
      format === 'css' ? 'CSS copied' : 'JSON copied',
    );
  }

  async function copyValue(value: string) {
    await write(value, `${value} copied`);
  }

  return { selection, values, status, choose, reset, copy, copyValue };
}
