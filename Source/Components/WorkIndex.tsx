import { HeadingText } from './HeadingText.tsx';
import { SectionDivider } from './SectionDivider.tsx';
import { Projects } from '../Content/Portfolio.ts';
import { getIconMaskStyle } from './IconAssets.ts';
import { hoverBlurEvents } from './HoverMotion.ts';
import { PixelTagList, PixelTagIcon } from './PixelTags.tsx';

const tagIcons: Partial<Record<string, string>> = {
  Automation: 'Gear',
  'Party Game': 'Gamepad',
};

export function WorkIndex() {
  return (
    <section className="index section-start" id="work" aria-label="Работы">
      <SectionDivider label="Избранные работы" />
      {Projects.map((entry) => {
        const fullDate = entry.overview.createdAt.split('-').reverse().join('.');
        return (
          <a
            className="motion-color"
            key={entry.id}
            data-project={entry.id}
            href={'#' + entry.id}
            {...hoverBlurEvents}
          >
            <span
              aria-hidden="true"
              className="index-icon pixel-icon motion-color"
              style={getIconMaskStyle(entry.overview.icon)}
            />
            <span className="index-copy" data-hover-blur>
              <span className="index-title pixel-text">
                <HeadingText>{entry.title}</HeadingText>
              </span>
              <span className="index-description motion-color">{entry.overview.description}</span>
            </span>
            <span className="index-meta mono motion-color" data-hover-blur>
              <PixelTagList
                className="index-tags"
                items={entry.overview.tags.map((label) => ({
                  label,
                  icon: tagIcons[label] ?? label,
                }))}
              />
              <time dateTime={entry.overview.createdAt} title={fullDate} aria-label={fullDate}>
                <PixelTagIcon icon="Clock" />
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
