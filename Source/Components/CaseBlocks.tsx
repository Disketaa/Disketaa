import type { CaseBlock, CaseStudy, ImageBlock } from '../Content/CaseStudies.ts';
import { Illustration } from './Illustration.tsx';

// Native media must fit narrow viewports without stretching or changing the approved plate.
const mediaSizing = { maxWidth: '100%', height: 'auto' };

function ImageFigure({ block }: { block: ImageBlock }) {
  const { source, caption, figureNumber, note } = block;
  return (
    <figure>
      <div className="plate">
        {source.kind === 'illustration' ? (
          <Illustration illustration={source.illustration} />
        ) : (
          <img
            src={source.src}
            alt={source.alt}
            width={source.width}
            height={source.height}
            loading="lazy"
            decoding="async"
            style={mediaSizing}
          />
        )}
      </div>
      {(Boolean(caption) || Boolean(note)) && (
        <figcaption className="caption">
          {caption && (
            <span>
              {figureNumber && <>РИС. {figureNumber} / </>}
              {caption}
            </span>
          )}
          {note && <span className="dim2">{note}</span>}
        </figcaption>
      )}
    </figure>
  );
}

export function CaseBlockView({ block }: { block: CaseBlock }) {
  switch (block.kind) {
    case 'text':
      return block.label ? (
        <div className="detail">
          <span className="label">{block.label}</span>
          <p>{block.text}</p>
        </div>
      ) : (
        <p>{block.text}</p>
      );
    case 'image':
      return <ImageFigure block={block} />;
    case 'video':
      return (
        <figure>
          <div className="plate">
            <video
              controls
              style={mediaSizing}
              preload="metadata"
              playsInline
              aria-label={block.label}
              src={block.src}
              poster={block.poster}
              width={block.width}
              height={block.height}
            >
              {block.captions && (
                <track
                  kind="captions"
                  src={block.captions.src}
                  srcLang={block.captions.lang}
                  label={block.captions.label}
                />
              )}
            </video>
          </div>
          {block.caption && <figcaption className="caption">{block.caption}</figcaption>}
        </figure>
      );
    case 'gallery':
      return (
        <div>
          {block.images.map((image, index) => (
            <ImageFigure key={index} block={image} />
          ))}
          {block.caption && <p className="mono">{block.caption}</p>}
        </div>
      );
    case 'beforeAfter':
      return (
        <div>
          <div>
            <p className="label">До</p>
            <ImageFigure block={block.before} />
          </div>
          <div>
            <p className="label">После</p>
            <ImageFigure block={block.after} />
          </div>
          {block.caption && <p className="mono">{block.caption}</p>}
        </div>
      );
    case 'metrics':
      return (
        <div>
          <dl>
            {block.items.map((item, index) => (
              <div key={index}>
                <dt className="label">{item.label}</dt>
                <dd>
                  {item.value}
                  {item.source && <p className="mono">{item.source}</p>}
                </dd>
              </div>
            ))}
          </dl>
          {block.caption && <p className="mono">{block.caption}</p>}
        </div>
      );
    case 'caption':
      return <p className="mono">{block.text}</p>;
  }
}

const sectionOrder = [
  ['problem', 'Проблема'],
  ['context', 'Контекст'],
  ['solution', 'Решение'],
  ['process', 'Процесс'],
  ['implementation', 'Реализация'],
  ['result', 'Подтверждённый результат'],
] as const;

export function CaseSections({ sections }: { sections: CaseStudy['sections'] }) {
  if (!sections) return null;
  return sectionOrder.map(([id, label]) => {
    const blocks = sections[id];
    return blocks?.length ? (
      <section key={id}>
        <h3>{label}</h3>
        {blocks.map((block, index) => (
          <CaseBlockView key={index} block={block} />
        ))}
      </section>
    ) : null;
  });
}
