import { Profile, Process, Projects } from '../Content/Portfolio.ts';
export function Practice() {
  return (
    <section id="practice" className="colophon" data-timeline-label="Practice">
      <div className="ruler" />
      <div className="sect-label mono">
        <b>{String(Projects.length + 1).padStart(2, '0')} / PRACTICE</b>
        <span>Independent work</span>
      </div>
      <h2 className="pixel-text">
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
