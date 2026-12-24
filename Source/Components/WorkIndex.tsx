import { Projects } from '../Content/Portfolio.ts';
export function WorkIndex() {
  const first = Projects.at(0)?.number;
  const last = Projects.at(-1)?.number;
  const range = first === last ? first : [first, last].filter(Boolean).join('—');
  return (
    <section className="index" id="work" aria-label="Index">
      <p className="eyebrow">{range} &nbsp; / &nbsp; INDEX OF WORK</p>
      {Projects.map((entry) => (
        <a className="motion-color" key={entry.id} href={'#' + entry.id}>
          <span className="mono">{entry.number}</span>
          <strong className="pixel-text">{entry.title}</strong>
          <span className="arr">↘</span>
        </a>
      ))}
    </section>
  );
}
