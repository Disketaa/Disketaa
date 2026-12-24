import { ProfileSteps } from '../Content/Portfolio.ts';
export function ProfileSection() {
  return (
    <section
      className="profile"
      id="profile"
      data-timeline-label="Профиль"
      aria-labelledby="profile-title"
    >
      <header className="profile-caption mono">02 / PROFILE</header>
      <div className="profile-title">
        <h2 id="profile-title">
          Не в один
          <br />
          промпт.
        </h2>
        <span className="mono">Рабочий метод / 01-04</span>
      </div>
      <ol className="profile-steps">
        {ProfileSteps.map(([label, title, detail], index) => (
          <li key={label} className="profile-step">
            <span className="profile-number">{String(index + 1).padStart(2, '0')}</span>
            <span className="mono">{label}</span>
            <h3>{title}</h3>
            <p>{detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
