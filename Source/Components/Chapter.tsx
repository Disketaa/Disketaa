import { HeadingText } from './HeadingText.tsx';
import { SectionDivider } from './SectionDivider.tsx';
import type { Project } from '../Content/Portfolio.ts';
import { caseStudies } from '../Content/CaseStudies.ts';
import { CaseBlockView, CaseSections } from './CaseBlocks.tsx';
export function Chapter({ project }: { project: Project }) {
  const sections = caseStudies.find((study) => study.slug === project.id)?.sections;
  return (
    <section className={['chapter', project.variant].filter(Boolean).join(' ')} id={project.id}>
      <span className="serial mono">DK / РАЗДЕЛ {project.number}</span>
      <SectionDivider label={project.category} />
      <h2 className="name pixel-text">
        <HeadingText>{project.title}</HeadingText>
      </h2>
      {project.blocks.map((block, index) => (
        <CaseBlockView key={block.kind + String(index)} block={block} />
      ))}
      {sections && <CaseSections sections={sections} />}
    </section>
  );
}
