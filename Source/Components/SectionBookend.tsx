import { Profile } from '../Content/Portfolio.ts';

export function SectionBookend({ label }: { label: string }) {
  return (
    <div className="section-bookend mono">
      <span className="eyebrow">{label}</span>
      <span>{Profile.name} / Портфолио</span>
    </div>
  );
}
