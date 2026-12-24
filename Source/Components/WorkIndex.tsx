import { Projects } from '../Content/Portfolio.ts';
import { getIconMaskStyle } from './IconAssets.ts';
import { clearHoverBlur, pulseHoverBlur } from './HoverMotion.ts';
import type { PointerEvent, FocusEvent, CSSProperties } from 'react';
import { pixelBlockToken } from './PixelCornerGeometry.ts';

const tagIcons: Partial<Record<string, string>> = {
  Automation: 'Gear',
  'Party Game': 'Gamepad',
};

const tagCorners = {
  '--pixel-corner-block': pixelBlockToken(2),
  '--pixel-corner-block-right': pixelBlockToken(2),
} as CSSProperties;

function pulse(event: PointerEvent<HTMLAnchorElement> | FocusEvent<HTMLAnchorElement>) {
  if ('pointerType' in event && event.pointerType === 'touch') return;
  pulseHoverBlur(event.currentTarget);
}

function clearPulse(event: PointerEvent<HTMLAnchorElement> | FocusEvent<HTMLAnchorElement>) {
  clearHoverBlur(event.currentTarget);
}

export function WorkIndex() {
  const first = Projects.at(0)?.number;
  const last = Projects.at(-1)?.number;
  const range = first === last ? first : [first, last].filter(Boolean).join('–');
  return (
    <section className="index section-start" id="work" aria-label="Работы">
      <p className="eyebrow">{range} &nbsp; / &nbsp; ИЗБРАННЫЕ РАБОТЫ</p>
      {Projects.map((entry) => {
        const fullDate = entry.overview.createdAt.split('-').reverse().join('.');
        return (
          <a
            className="motion-color"
            key={entry.id}
            data-project={entry.id}
            href={'#' + entry.id}
            onPointerEnter={pulse}
            onPointerLeave={clearPulse}
            onFocus={pulse}
            onBlur={clearPulse}
          >
            <span
              aria-hidden="true"
              className="index-icon pixel-icon motion-color"
              style={getIconMaskStyle(entry.overview.icon)}
            />
            <span className="index-copy" data-hover-blur>
              <span className="index-title pixel-text">{entry.title}</span>
              <span className="index-description motion-color">{entry.overview.description}</span>
            </span>
            <span className="index-meta mono motion-color" data-hover-blur>
              <span className="index-tags">
                {entry.overview.tags.map((tag) => {
                  const icon = getIconMaskStyle(tagIcons[tag] ?? tag);
                  return (
                    <span
                      className="index-tag pixel-plate pixel-corner-mask-1"
                      key={tag}
                      style={tagCorners}
                      title={tag}
                    >
                      {icon && (
                        <span
                          className="index-meta-icon pixel-icon"
                          aria-hidden="true"
                          style={icon}
                        />
                      )}
                      <span className="index-tag-text">{tag}</span>
                    </span>
                  );
                })}
              </span>
              <time dateTime={entry.overview.createdAt} title={fullDate} aria-label={fullDate}>
                <span
                  className="index-meta-icon pixel-icon"
                  aria-hidden="true"
                  style={getIconMaskStyle('Clock')}
                />
                <span className="index-date-full" aria-hidden="true">
                  {fullDate}
                </span>
                <span className="index-date-year" aria-hidden="true">
                  {entry.overview.createdAt.slice(0, 4)}
                </span>
              </time>
            </span>
            <span
              className="index-arrow pixel-icon"
              aria-hidden="true"
              style={getIconMaskStyle('LinkArrow')}
            />
          </a>
        );
      })}
    </section>
  );
}
