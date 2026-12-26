import { useLayoutEffect, useMemo, useRef } from 'react';
import type { ChangeEvent } from 'react';
import { caseColorNames, previewColors } from './UseUnorthodoxPalette.ts';
import type { useUnorthodoxPalette } from './UseUnorthodoxPalette.ts';
import { createColorTokenScope } from './ColorTokens.ts';
import { createPortal } from 'react-dom';
import { CaseBlockView } from '../Components/CaseBlocks.tsx';
import { HeadingText } from '../Components/HeadingText.tsx';
import type { CaseBlock } from '../Content/CaseStudies.ts';
import star from './Unorthodox/Star.svg';
import ghost from './Unorthodox/Ghost.svg';
import './UnorthodoxCase.css';

const story = [
  {
    title: 'Откуда идея',
    block: {
      kind: 'text',
      text: 'Мы с друзьями играли в Jackbox. А в YouTube Shorts я увидел другую игру: называешь слово, но если кто-то назвал то же самое, выбываешь. Захотелось попробовать эту идею в нашей компании.',
    },
  },
  {
    title: 'Как столкнуть ответы',
    block: {
      kind: 'text',
      text: 'Чтобы совпадение оказалось сюрпризом, все получают одну тему и пишут отдельно. Только потом игра раскрывает ответы вместе и отмечает повторы.',
    },
  },
  {
    title: 'Что решает компания',
    block: {
      kind: 'text',
      text: 'Не всякий редкий ответ хорош. После раскрытия игроки голосуют за находки друг друга, а ведущий может вычеркнуть ответ не по теме.',
    },
  },
] satisfies readonly { title: string; block: CaseBlock }[];
const examples = [
  { word: 'Москва', note: 'Ответ повторился', repeated: true, image: ghost },
  { word: 'Вена', note: 'Другой ответ', repeated: false, image: star },
] as const;
const question = 'Назовите столицу в Европе.';
const headline = 'Мало просто ответить правильно.';

function Narrative() {
  return (
    <div className="uq-narrative">
      {story.map(({ title, block }) => (
        <section className="uq-note" key={title}>
          <h4>{title}</h4>
          <CaseBlockView block={block} />
        </section>
      ))}
    </div>
  );
}

function Example() {
  return (
    <div className="uq-example">
      <p className="label uq-kicker">Из игровой партии / тема</p>
      <h4>{question}</h4>
      <div className="uq-answers">
        {examples.map(({ word, note, repeated, image }) => (
          <div key={word} className="uq-answer">
            <img src={image} alt="" width="96" height="96" />
            <div>
              {repeated ? <s>{word}</s> : <strong>{word}</strong>}
              <small className="mono">{note}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
function Spread() {
  return (
    <>
      <div className="uq-spread">
        <div>
          <h3 className="uq-lead">
            <HeadingText>{headline}</HeadingText>
          </h3>
          <Example />
        </div>
        <div className="uq-film" aria-label="Место для будущего видео" role="img" />
      </div>
      <Narrative />
    </>
  );
}
export function UnorthodoxPreview({ color }: { color: string }) {
  const section = document.getElementById('unorthodox');
  const paper = useRef<HTMLDivElement>(null);
  const paperStyle = useMemo(() => ({ backgroundColor: color }), [color]);
  useLayoutEffect(() => {
    if (!section || !paper.current) return;
    const layer = paper.current;
    const chapter = section;
    const controller = createColorTokenScope(chapter, caseColorNames);
    const palette = previewColors(color, controller.values());
    controller.apply(palette.roles);
    section.classList.add('uq-static');
    section.classList.toggle('uq-light', palette.light);

    // Full bleed to the actual content viewport, including when a native scrollbar is present.
    function fitPaper() {
      const left = chapter.getBoundingClientRect().left + chapter.clientLeft;
      layer.style.left = String(-left) + 'px';
      layer.style.width = String(document.documentElement.clientWidth) + 'px';
    }
    fitPaper();
    window.addEventListener('resize', fitPaper, { passive: true });
    return () => {
      window.removeEventListener('resize', fitPaper);
      controller.reset();
      section.classList.remove('uq-static', 'uq-light');
    };
  }, [color, section]);

  if (!section) return null;
  return createPortal(
    <>
      <div aria-hidden="true" ref={paper} className="uq-paper">
        <div className="uq-paper-surface pixel-corner-mask-1" style={paperStyle} />
      </div>
      <article className="uq-case" aria-label="Кейс Unorthodox">
        <Spread />
      </article>
    </>,
    section,
  );
}

export function UnorthodoxControl({ color, choose }: ReturnType<typeof useUnorthodoxPalette>) {
  function change(event: ChangeEvent<HTMLInputElement>) {
    choose(event.currentTarget.value);
  }
  return (
    <div className="debug-playground-controls">
      <label>
        Unorthodox / Background
        <input type="color" value={color} onChange={change} aria-label="Case background color" />
        <output>{color}</output>
      </label>
      <a href="#unorthodox">К кейсу ↓</a>
    </div>
  );
}
