import type { CSSProperties } from 'react';
import { getIconMaskStyle } from './IconAssets.ts';
import { pixelBlockToken } from './PixelCornerGeometry.ts';

import { getTagToneStyle } from './TagTone.ts';
import type { TagTone } from './TagTone.ts';

export type PixelTagItem = { label: string; icon?: string };

const corners = {
  '--pixel-corner-block': pixelBlockToken(2),
  '--pixel-corner-block-right': pixelBlockToken(2),
} as CSSProperties;

export function PixelTagIcon({ icon }: { icon?: string }) {
  const style = icon ? getIconMaskStyle(icon) : undefined;
  return style ? (
    <span className="pixel-tag-icon pixel-icon" aria-hidden="true" style={style} />
  ) : null;
}

export function PixelTagList({
  items,
  className,
  tone,
  showTitle = true,
}: {
  items: readonly PixelTagItem[];
  className?: string;
  tone?: TagTone;
  showTitle?: boolean;
}) {
  return (
    <span
      className={className ? 'pixel-tags ' + className : 'pixel-tags'}
      data-tone={tone}
      style={getTagToneStyle(tone)}
    >
      {items.map(({ label, icon }) => (
        <span
          className="pixel-tag pixel-plate pixel-corner-mask-1"
          key={label}
          style={corners}
          title={showTitle ? label : undefined}
        >
          {icon && <PixelTagIcon icon={icon} />}
          <span className="pixel-tag-text">{label}</span>
        </span>
      ))}
    </span>
  );
}
