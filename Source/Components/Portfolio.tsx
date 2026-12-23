import { Projects } from '../Content/Portfolio.ts';
import { Chapter } from './Chapter.tsx';
import { Hero } from './Hero.tsx';
import { Header, Footer } from './Navigation.tsx';
import { PixelStudies, Practice } from './Practice.tsx';
import { WorkIndex } from './WorkIndex.tsx';
export function Portfolio() {
  return (
    <>
      <a className="skip" href="#work">
        Skip to selected work
      </a>
      <main className="frame" id="top">
        <Header />
        <Hero />
        <WorkIndex />
        {Projects.map((project) => (
          <Chapter key={project.id} project={project} />
        ))}
        <PixelStudies />
        <Practice />
        <Footer />
      </main>
    </>
  );
}
