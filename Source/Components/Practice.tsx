import { Illustrations, Profile, Process } from '../Content/Portfolio.ts';
import { Illustration } from './Illustration.tsx';
export function PixelStudies() {
  return (
    <section className="atlas" id="pixels">
      <div className="mono">04 / FIELD NOTES</div>
      <h2>Pixel studies.</h2>
      <figure className="plate">
        <Illustration illustration={Illustrations.pixels} />
      </figure>
      <p>{Profile.pixels}</p>
    </section>
  );
}
export function Practice() {
  return (
    <section id="practice" className="colophon">
      <div className="ruler" />
      <div className="sect-label mono">
        <b>05 / PRACTICE</b>
        <span>Independent work</span>
      </div>
      <h2>
        From idea
        <br />
        to interface.
      </h2>
      <div className="about">
        <p>{Profile.about}</p>
        <div className="method">
          {Process.map((step, index) => (
            <details key={step.label} open={index === 0}>
              <summary>{step.label}</summary>
              <p className="answer">{step.text}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
