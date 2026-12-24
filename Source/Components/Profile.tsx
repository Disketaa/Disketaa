import { useEffect, useRef } from 'react';
import { isSiteMotionReady, onSiteMotionReady } from './AnimationStartup.ts';
import { ProfileSteps } from '../Content/Portfolio.ts';
import { getIconMaskStyle } from './IconAssets.ts';

export function ProfileSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return;
    let visible = false;
    const sync = () =>
      section.toggleAttribute(
        'data-profile-motion',
        isSiteMotionReady() && visible && !document.hidden,
      );
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      sync();
    });
    observer.observe(section);
    document.addEventListener('visibilitychange', sync);
    const stopStartup = onSiteMotionReady(sync);
    return () => {
      stopStartup();
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      section.removeAttribute('data-profile-motion');
    };
  }, []);
  return (
    <section
      className="profile"
      ref={sectionRef}
      id="profile"
      data-timeline-label="Профиль"
      aria-labelledby="profile-title"
    >
      <header className="profile-caption eyebrow">02 / ПРОФИЛЬ</header>
      <div className="profile-title">
        <h2 id="profile-title" data-shelves-reveal="">
          Не в один
          <br />
          промпт.
        </h2>
        <span className="mono">Рабочий метод / 01-04</span>
      </div>
      <ol className="profile-steps">
        {ProfileSteps.map(([label, title, detail, icon], index) => (
          <li key={label} className="profile-step">
            <span className="profile-connection" aria-hidden="true" />
            <span className="profile-number">{String(index + 1).padStart(2, '0')}</span>
            <span className="profile-label mono">
              {label}
              <span
                className="profile-icon pixel-icon"
                aria-hidden="true"
                style={getIconMaskStyle(icon)}
              />
            </span>
            <h3>{title}</h3>
            <p>{detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
