import { Projects } from '../Content/Portfolio.ts';
export function WorkIndex() {
  const entries = [...Projects, { id: 'pixels', title: 'Pixel & game studies', number: '04' }];
  return (
    <section className="index" id="work" aria-label="Index">
      <p className="eyebrow">01—04 &nbsp; / &nbsp; INDEX OF WORK</p>
      {entries.map((entry) => (
        <a key={entry.id} href={'#' + entry.id}>
          <span className="mono">{entry.number}</span>
          <strong>{entry.title}</strong>
          <span className="arr">↘</span>
        </a>
      ))}
    </section>
  );
}
