/** Keep punctuation as ordinary, selectable text with the shared muted heading color. */
export function HeadingText({ children }: { children: string }) {
  return children.split(/([\p{P}\p{S}]+)/u).map((part, index) =>
    index % 2 === 1 ? (
      <span className="heading-punctuation" key={index}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}
