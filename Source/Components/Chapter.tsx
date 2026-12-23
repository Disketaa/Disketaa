import type { Project } from '../Content/Portfolio.ts';
import { Illustration } from './Illustration.tsx';
export function Chapter({ project }: { project: Project }) {
  return (
    <section className={['chapter', project.variant].filter(Boolean).join(' ')} id={project.id}>
      <span className="serial mono">DK / SECTION {project.number}</span>
      <div className="sect-label mono">
        <b>
          {project.number} / {project.category}
        </b>
        <span className="minor">DISKETAA — SELECTED WORK</span>
      </div>
      <h2 className="name">{project.title}</h2>
      <figure>
        <div className="plate">
          <Illustration illustration={project.illustration} />
        </div>
        <figcaption className="caption">
          <span>
            FIG. {project.number} / {project.caption}
          </span>
          <span className="dim2">Illustrated preview</span>
        </figcaption>
      </figure>
      <div className="detail">
        <span className="label">{project.role}</span>
        <p>{project.description}</p>
      </div>
    </section>
  );
}
