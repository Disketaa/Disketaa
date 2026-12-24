import { Illustrations, Profile } from '../Content/Portfolio.ts';
import { Illustration } from './Illustration.tsx';
export function Hero() {
  return (
    <section className="hero" data-timeline-label="Начало">
      <h1 aria-label={Profile.name}>
        <Illustration illustration={Illustrations.word} />
      </h1>
      <div className="intro">
        <span className="cross">+</span>
        <h2 className="pixel-text">
          {Profile.role[0]}
          <br />
          {Profile.role[1]}
        </h2>
        <p>{Profile.intro}</p>
      </div>
      <figure className="hero-art">
        <Illustration illustration={Illustrations.hero} />
        <figcaption className="artnote">{Profile.heroCaption}</figcaption>
      </figure>
    </section>
  );
}
