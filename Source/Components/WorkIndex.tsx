import { Projects } from '../Content/Portfolio.ts';
export function WorkIndex() {
  const first = Projects.at(0)?.number;
  const last = Projects.at(-1)?.number;
  const range = first === last ? first : [first, last].filter(Boolean).join('—');
  return (
    <section className="index" id="work" aria-label="Работы">
      <p className="eyebrow">{range} &nbsp; / &nbsp; ИЗБРАННЫЕ РАБОТЫ</p>
      {Projects.map((entry) => (
        <a className="motion-color" key={entry.id} href={'#' + entry.id}>
          <span className="mono">{entry.number}</span>
          <span className="index-title pixel-text">{entry.title}</span>
          <span className="arr">↘</span>
        </a>
      ))}
    </section>
  );
}
