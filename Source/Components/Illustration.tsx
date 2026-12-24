import type { Illustration as IllustrationData } from '../Content/Portfolio.ts';
const files = import.meta.glob<string>('../Assets/*.svg', {
  eager: true,
  import: 'default',
  query: '?raw',
});
// Only checked-in SVG artwork is trusted markup. Never pass case copy or external files here.
const drawings = new Map(
  Object.entries(files).map(([path, svg]) => {
    const openingEnd = svg.indexOf('>');
    const closingStart = svg.lastIndexOf('</svg>');
    if (!svg.startsWith('<svg ') || openingEnd < 0 || closingStart <= openingEnd)
      throw new Error('Invalid portfolio artwork: ' + path);
    return [path, { __html: svg.slice(openingEnd + 1, closingStart) }];
  }),
);
export function Illustration({ illustration }: { illustration: IllustrationData }) {
  const artwork = drawings.get('../Assets/' + illustration.file + '.svg');
  if (!artwork) throw new Error('Missing portfolio artwork: ' + illustration.file);
  const accessible = illustration.alt
    ? { role: 'img', 'aria-label': illustration.alt }
    : { className: 'word', 'aria-hidden': true };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      {...accessible}
      viewBox={`0 ${String(illustration.viewBoxY ?? 0)} ${String(illustration.width)} ${String(illustration.height)}`}
      dangerouslySetInnerHTML={artwork}
    />
  );
}
