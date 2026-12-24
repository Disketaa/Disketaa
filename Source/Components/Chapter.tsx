import type { Project } from '../Content/Portfolio.ts';
import { caseStudies } from '../Content/CaseStudies.ts';
import { CaseBlockView, CaseSections } from './CaseBlocks.tsx';
export function Chapter({ project }: { project: Project }) {
  const sections = caseStudies.find((study) => study.slug === project.id)?.sections;
  return (
    <section className={['chapter', project.variant].filter(Boolean).join(' ')} id={project.id}>
      <span className="serial mono">DK / РАЗДЕЛ {project.number}</span>
      <div className="sect-label mono">
        <b>
          {project.number} / {project.category}
        </b>
        <span className="minor">DISKETAA — ИЗБРАННЫЕ РАБОТЫ</span>
      </div>
      <h2 className="name pixel-text">{project.title}</h2>
      {project.blocks.map((block, index) => (
        <CaseBlockView key={block.kind + String(index)} block={block} />
      ))}
      {sections && <CaseSections sections={sections} />}
    </section>
  );
}
