import { HeadingText } from './HeadingText.tsx';
import { lazy, Suspense } from 'react';
import { SectionBookend } from './SectionBookend.tsx';
import { ContactRays } from './ContactRays.tsx';
import { ContactButtons } from './ContactButtons.tsx';
import { ContactArt } from './ContactArt.tsx';
const contactLabel = 'Контакты';

const ContactArtPreview = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import('../Debug/ContactArt.tsx')).ContactArt }))
  : null;

const productionArt = <ContactArt />;

export function Contact() {
  const preview =
    ContactArtPreview &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('debug');
  return (
    <section id="contact" className="end section-start" data-timeline-label={contactLabel}>
      <ContactRays />
      <SectionBookend label={'02 / ' + contactLabel} />
      <div className="section-intro">
        <h2>
          <HeadingText>Открыт к предложениям.</HeadingText>
        </h2>
        <p>Ищу команду или проект, где смогу проектировать и создавать продукты.</p>
      </div>
      <ContactButtons />
      {ContactArtPreview && preview ? (
        <Suspense fallback={productionArt}>
          <ContactArtPreview />
        </Suspense>
      ) : (
        productionArt
      )}
    </section>
  );
}
