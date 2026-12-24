import { useEffect } from 'react';
import type { RefObject } from 'react';
import {
  diagramSide,
  diagramWidth,
  diagramHeight,
  diagramDepth,
  stackExpanded,
} from './PracticeDiagramGeometry.ts';

const plateHeight = diagramSide + diagramDepth;
const plateCenter = plateHeight / 2;

export function usePracticeDiagramLayout(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const diagram = ref.current;
    const slot = diagram?.querySelector<HTMLElement>('.practice-diagram-art-slot');
    const art = slot?.querySelector<SVGSVGElement>('svg');
    if (!diagram || !slot || !art) return;
    const artElement = art;
    const slotElement = slot;
    const rows = [...diagram.querySelectorAll<HTMLElement>('[data-callout]')];
    const layers = [...art.querySelectorAll<SVGGElement>('[data-stack-index]')];
    const mobile = matchMedia('(max-width: 680px)');
    let observer: ResizeObserver | undefined;

    function reset() {
      artElement.setAttribute(
        'viewBox',
        '0 0 ' + String(diagramWidth) + ' ' + String(diagramHeight),
      );
      for (const layer of layers) {
        const index = Number(layer.dataset.stackIndex);
        layer.setAttribute('transform', 'translate(0 ' + String(stackExpanded[index] ?? 0) + ')');
      }
    }

    function measure() {
      const bounds = slotElement.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0 || rows.length < 2) return;
      const centers = rows.map((row) => {
        const rect = row.getBoundingClientRect();
        return rect.top + rect.height / 2 - bounds.top;
      });
      const first = centers[0] ?? 0;
      const last = centers.at(-1) ?? bounds.height;
      const gap = Math.min(
        ...centers.slice(1).map((center, index) => center - (centers[index] ?? 0)),
      );
      const width = diagramSide * Math.sqrt(3);
      // Compact the stack while reserving enough room for the visible face and rotation.
      // Clamp its outer layers to the art slot; at most half a plate overlaps its neighbor.
      const scale = Math.max(
        0.01,
        Math.min(
          bounds.width / width,
          (1.5 * gap) / (plateHeight + 10.5),
          bounds.height / (plateHeight + 10.5 + ((rows.length - 1) * plateHeight) / 2),
        ),
      );
      const start = Math.max(first, plateCenter * scale);
      const end = Math.min(last, bounds.height - (plateCenter + 10) * scale);
      const x = bounds.width - diagramWidth * scale;
      artElement.setAttribute(
        'viewBox',
        '0 0 ' + String(bounds.width) + ' ' + String(bounds.height),
      );
      for (const layer of layers) {
        const index = Number(layer.dataset.stackIndex);
        const fraction = ((centers[index] ?? first) - first) / (last - first);
        const y = start + fraction * (end - start) - plateCenter * scale;
        layer.setAttribute(
          'transform',
          'translate(' + String(x) + ' ' + String(y) + ') scale(' + String(scale) + ')',
        );
      }
    }

    function configure() {
      observer?.disconnect();
      if (mobile.matches || typeof ResizeObserver === 'undefined') {
        reset();
        return;
      }
      measure();
      observer = new ResizeObserver(measure);
      observer.observe(slotElement);
      for (const row of rows) observer.observe(row);
    }

    configure();
    mobile.addEventListener('change', configure);
    return () => {
      observer?.disconnect();
      mobile.removeEventListener('change', configure);
      reset();
    };
  }, [ref]);
}
