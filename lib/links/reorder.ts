export interface ReorderableLink {
  id: string;
  sort_order: number;
}

export interface ReorderUpdate {
  id: string;
  sort_order: number;
}

/**
 * Given a page's links (already ordered the same way getMyPage()/moveLink's
 * own query orders them -- sort_order then id, so ties resolve the same way
 * everywhere), computes the full renumbered sort_order for every link after
 * swapping `linkId` one position in `direction`.
 *
 * Renumbers ALL links (0..n-1) rather than swapping just the two target
 * rows' sort_order values -- swapping two equal values (which old/corrupted
 * data can have) is a no-op, and this needs to never be a no-op regardless
 * of what sort_order values were already sitting in the DB. See moveLink in
 * app/dashboard/actions.ts for the full history of that bug.
 *
 * Returns null if the move is out of bounds (already first/last, or the id
 * isn't in the list) -- caller should treat that as "nothing to do."
 */
export function computeReorder<T extends ReorderableLink>(
  links: T[],
  linkId: string,
  direction: "up" | "down"
): ReorderUpdate[] | null {
  const index = links.findIndex((l) => l.id === linkId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= links.length) return null;

  const reordered = [...links];
  [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];

  return reordered.map((link, i) => ({ id: link.id, sort_order: i }));
}
