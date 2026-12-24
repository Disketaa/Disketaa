import { Illustrations, Profile } from '../Content/Portfolio.ts';
import { Illustration } from './Illustration.tsx';
import { HeroPortrait } from './HeroPortrait.tsx';
import { HeroFloppy } from './HeroFloppy.tsx';
import LinkArrow from '../Assets/Icons/LinkArrow.svg?url';

const arrowStyle = { maskImage: 'url(' + JSON.stringify(LinkArrow) + ')' };
export function Hero() {
  return (
    <section className="hero" data-timeline-label="Начало">
      <h1 aria-label={Profile.name}>
        <Illustration illustration={Illustrations.word} />
      </h1>
      <div className="hero-introduction">
        <div className="hero-study-meta mono">
          <span>01 / Введение</span>
          <span>Disketaa / Портфолио</span>
        </div>
        <div className="hero-study-grid">
          <h2 className="hero-study-title" data-shelves-reveal="">
            <span className="hero-study-muted">Продуктовый</span> дизайнер
            <br />
            <span className="hero-study-muted">и</span> разработчик
            <span className="hero-study-muted">.</span>
          </h2>
          <figure className="hero-study-art">
            <div className="hero-study-images">
              <HeroFloppy />
              <HeroPortrait />
            </div>
            <figcaption className="artnote">Фигура A / Автопортрет</figcaption>
          </figure>
          <div className="hero-study-copy">
            <p>Проектирую интерфейсы и довожу их до работающих продуктов.</p>
          </div>
          <a className="hero-study-link mono motion-color" href="#work">
            <span aria-hidden="true">■</span> Смотреть проекты{' '}
            <span className="hero-study-link-arrow" aria-hidden="true" style={arrowStyle} />
          </a>
        </div>
      </div>
    </section>
  );
}
