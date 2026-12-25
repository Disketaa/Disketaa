export function SectionDivider({ label }: { label?: string }) {
  return (
    <div className="section-divider mono" aria-hidden={label ? undefined : true}>
      {label}
    </div>
  );
}
