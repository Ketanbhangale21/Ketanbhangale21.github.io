/** A section heading whose words rise into place, one after another, as it scrolls in. */
export function Title({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="title">
      {children.split(" ").flatMap((word, i) => [i ? " " : "", <span key={i}><span>{word}</span></span>])}
    </h2>
  );
}
