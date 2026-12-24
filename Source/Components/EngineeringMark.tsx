import { useId } from 'react';
import { getIconUrl } from './IconAssets.ts';
import { engineeringTopics } from '../Content/Practice.ts';
import type { EngineeringTopic } from '../Content/Practice.ts';
import type { CSSProperties } from 'react';

const alphaMask = { maskType: 'alpha' } satisfies CSSProperties;

export function EngineeringMark({ topic }: { topic: EngineeringTopic['id'] }) {
  const maskId = useId();
  const icon = engineeringTopics.find((item) => item.id === topic)?.icon;
  const url = icon ? getIconUrl(icon) : undefined;
  return (
    <svg
      className="practice-engineering-mark"
      viewBox="0 0 32 32"
      width="32"
      height="32"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <defs>
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="32"
          height="32"
          style={alphaMask}
        >
          <image href={url} x="2" y="2" width="28" height="28" className="practice-icon-image" />
        </mask>
      </defs>
      <rect width="32" height="32" fill="currentColor" mask={'url(#' + maskId + ')'} />
    </svg>
  );
}
