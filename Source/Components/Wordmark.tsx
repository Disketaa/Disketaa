import svg from '../Assets/Wordmark.svg?raw';

// The local wordmark's masks and echo layers are needed by its motion controller.
const openingEnd = svg.indexOf('>');
const closingStart = svg.lastIndexOf('</svg>');
if (!svg.startsWith('<svg ') || openingEnd < 0 || closingStart <= openingEnd)
  throw new Error('Invalid wordmark artwork');
const artwork = { __html: svg.slice(openingEnd + 1, closingStart) };

export function Wordmark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="word"
      aria-hidden="true"
      viewBox="0 -156 768 334"
      dangerouslySetInnerHTML={artwork}
    />
  );
}
