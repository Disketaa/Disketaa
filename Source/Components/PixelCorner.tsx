import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { effectivePixelRadius, pixelBlockToken, pixelBorderToken } from './PixelCornerGeometry.ts';
import type { PixelBlock, PixelBorder, PixelRadius } from './PixelCornerGeometry.ts';
import '../Styles/PixelCorner.css';

type PixelCornerProps = {
  radius: PixelRadius;
  block?: PixelBlock;
  border?: PixelBorder;
  children?: ReactNode;
  className?: string;
  as?: 'div' | 'button';
  onClick?: () => void;
  ariaLabel?: string;
};

type CornerVariables = CSSProperties & {
  '--pixel-corner-block': string;
  '--pixel-corner-block-right': string;
  '--pixel-corner-border': string;
};

// The wrapper retains the native hit target and focus outline. Only the two
// visual layers are clipped, using the same fixed mask for the inset border.
export function PixelCorner({
  radius,
  block = 4,
  border = 0,
  children,
  className,
  as = 'div',
  onClick,
  ariaLabel,
}: PixelCornerProps) {
  const surfaceRef = useRef<HTMLDivElement | HTMLSpanElement>(null);
  const setSurface = useCallback((surface: HTMLDivElement | HTMLSpanElement | null) => {
    surfaceRef.current = surface;
  }, []);
  const variables = useMemo<CornerVariables>(
    () => ({
      '--pixel-corner-block': pixelBlockToken(block),
      '--pixel-corner-block-right': pixelBlockToken(block),
      '--pixel-corner-border': pixelBorderToken(border),
    }),
    [block, border],
  );
  const classes = ['pixel-corner', as === 'button' ? 'pixel-corner-button' : '', className]
    .filter(Boolean)
    .join(' ');

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    const wrapper = surface?.closest<HTMLElement>('.pixel-corner');
    if (!surface || !wrapper) return;

    let disposed = false;
    function apply(width: number, height: number) {
      if (disposed || !wrapper) return;
      const next = String(effectivePixelRadius(radius, block, width, height));
      if (wrapper.dataset.effectiveRadius !== next) wrapper.dataset.effectiveRadius = next;
    }

    const bounds = surface.getBoundingClientRect();
    apply(bounds.width, bounds.height);
    const observer = new ResizeObserver((entries) => {
      const dimensions = entries[0]?.borderBoxSize[0];
      if (dimensions) apply(dimensions.inlineSize, dimensions.blockSize);
      else {
        const rect = surface.getBoundingClientRect();
        apply(rect.width, rect.height);
      }
    });
    observer.observe(surface, { box: 'border-box' });
    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [radius, block, border, as]);

  const Layer = as === 'button' ? 'span' : 'div';
  const content = (
    <Layer className="pixel-corner-outer">
      <Layer className="pixel-corner-surface" ref={setSurface}>
        {children}
      </Layer>
    </Layer>
  );

  return as === 'button' ? (
    <button
      type="button"
      aria-label={ariaLabel}
      className={classes}
      style={variables}
      data-radius={radius}
      data-effective-radius="0"
      onClick={onClick}
    >
      {content}
    </button>
  ) : (
    <div
      aria-label={ariaLabel}
      className={classes}
      style={variables}
      data-radius={radius}
      data-effective-radius="0"
    >
      {content}
    </div>
  );
}
