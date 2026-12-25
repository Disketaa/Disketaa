import { HeadingText } from './HeadingText.tsx';
import { Profile } from '../Content/Portfolio.ts';
import { Wordmark } from './Wordmark.tsx';
import { HeroPortrait } from './HeroPortrait.tsx';
import { HeroFloppy } from './HeroFloppy.tsx';
import { SectionBookend } from './SectionBookend.tsx';

export function Hero() {
  return (
    <section className="hero" data-timeline-label="Начало">
      <h1 aria-label={Profile.name}>
        <Wordmark />
      </h1>
      <div className="hero-introduction">
        <SectionBookend label="01 / Введение" />
        <div className="hero-study-grid">
          <h2 className="hero-study-title" data-shelves-reveal="">
            <span className="hero-study-muted">Продуктовый</span> дизайнер
            <br />
            <span className="hero-study-muted">и</span> разработчик
            <HeadingText>.</HeadingText>
          </h2>
          <figure className="hero-study-art">
            <div className="hero-study-images">
              <HeroFloppy />
              <HeroPortrait />
            </div>
            <figcaption className="artnote">Я</figcaption>
          </figure>
          <div className="hero-study-copy">
            <p>Проектирую интерфейсы и довожу их до работающих продуктов.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
