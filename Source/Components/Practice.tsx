import { Profile, Process, Projects } from '../Content/Portfolio.ts';
export function Practice() {
  return (
    <section id="practice" className="colophon" data-timeline-label="Подход">
      <div className="ruler" />
      <div className="sect-label mono">
        <b>{String(Projects.length + 1).padStart(2, '0')} / ПОДХОД</b>
        <span>Самостоятельные проекты</span>
      </div>
      <h2 className="pixel-text">
        От идеи
        <br />к интерфейсу.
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
