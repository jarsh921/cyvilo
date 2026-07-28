export function CornerFrame({
  tag,
  variant = "marks",
}: {
  tag?: string;
  variant?: "marks" | "note";
}) {
  if (variant === "note") {
    return tag ? <span className="cornernote">{tag}</span> : null;
  }

  return (
    <>
      {/* No top-right mark -- the Cyvilo badge always sits in that corner
          too, and the two would overlap. */}
      <div className="frame" aria-hidden="true">
        <span className="mark tl" />
        <span className="mark bl" />
        <span className="mark br" />
      </div>
      {tag ? <span className="tag">{tag}</span> : null}
    </>
  );
}
