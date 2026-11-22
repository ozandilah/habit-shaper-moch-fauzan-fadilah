/** Renders a headline with its last word set in the italic serif accent. */
export function AccentLast({ text }: { text: string }) {
  const cut = text.trimEnd().lastIndexOf(' ');
  if (cut === -1) return <em className="serif-accent">{text}</em>;
  return (
    <>
      {text.slice(0, cut)} <em className="serif-accent">{text.slice(cut + 1)}</em>
    </>
  );
}
