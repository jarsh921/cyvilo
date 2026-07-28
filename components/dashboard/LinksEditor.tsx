"use client";

import { useActionState, useEffect, useOptimistic, useState, useTransition } from "react";
import { addLink, deleteLink, moveLink, type FormState } from "@/app/dashboard/actions";
import type { MyLink } from "@/lib/dashboard/getMyPage";
import { LINK_LABEL_MAX_LENGTH, LINK_URL_MAX_LENGTH, MAX_LINKS_PER_PAGE, normalizeLinkUrl } from "@/lib/validation";
import { isAdultPlatformUrl } from "@/lib/moderation/adultPlatforms";
import { broadcastPreviewUpdate } from "@/lib/dashboard/previewBroadcast";

const initialState: FormState = { error: null };
const OPTIMISTIC_ID_PREFIX = "optimistic-";

type OptimisticAction =
  | { type: "add"; link: MyLink }
  | { type: "move"; linkId: string; direction: "up" | "down" }
  | { type: "delete"; linkId: string };

function checkIsAdultPlatform(url: string): boolean {
  try {
    return isAdultPlatformUrl(new URL(normalizeLinkUrl(url)));
  } catch {
    return false;
  }
}

export function LinksEditor({
  pageId,
  links,
}: {
  pageId: string;
  links: MyLink[];
}) {
  const [state, action, pending] = useActionState(addLink, initialState);
  const [, startTransition] = useTransition();
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [isExclusive, setIsExclusive] = useState(false);
  const [prevState, setPrevState] = useState(state);
  const adultPlatformDetected = checkIsAdultPlatform(url);
  const atLimit = links.length >= MAX_LINKS_PER_PAGE;

  // Every list edit (add, reorder, remove) shows its result immediately
  // instead of waiting out the real round trip + full dashboard re-render.
  // React reconciles this back to the real `links` prop once each
  // transition settles, so a rejected add just quietly disappears again
  // while the error message explains why.
  const [optimisticLinks, applyOptimistic] = useOptimistic<MyLink[], OptimisticAction>(
    links,
    (currentLinks, optimisticAction) => {
      if (optimisticAction.type === "add") {
        return [...currentLinks, optimisticAction.link];
      }
      if (optimisticAction.type === "delete") {
        return currentLinks.filter((l) => l.id !== optimisticAction.linkId);
      }
      const index = currentLinks.findIndex((l) => l.id === optimisticAction.linkId);
      const swapWith = optimisticAction.direction === "up" ? index - 1 : index + 1;
      if (index < 0 || swapWith < 0 || swapWith >= currentLinks.length) return currentLinks;
      const next = [...currentLinks];
      [next[index], next[swapWith]] = [next[swapWith], next[index]];
      return next;
    }
  );

  // Resets the form once a submit succeeds -- adjusted during render
  // (React's sanctioned pattern for "state changed, react to it") rather
  // than in an effect, so the reset can't lag a render behind the result.
  if (state !== prevState) {
    setPrevState(state);
    if (state !== initialState && !state.error) {
      setLabel("");
      setUrl("");
      setIsExclusive(false);
    }
  }

  // Covers add/move/delete uniformly -- all three funnel through the same
  // optimistic list, so one effect keeps the preview's links in sync with
  // whatever's currently shown here, without a separate broadcast call in
  // each handler.
  useEffect(() => {
    broadcastPreviewUpdate({
      links: optimisticLinks.map((l) => ({
        id: l.id,
        label: l.label,
        url: l.url,
        sort_order: l.sort_order,
        is_exclusive: l.is_exclusive,
        platform: l.platform,
      })),
    });
  }, [optimisticLinks]);

  async function handleSubmit(formData: FormData) {
    applyOptimistic({
      type: "add",
      link: {
        id: `${OPTIMISTIC_ID_PREFIX}${Date.now()}`,
        label: String(formData.get("label") ?? ""),
        url: normalizeLinkUrl(String(formData.get("url") ?? "")),
        sort_order: optimisticLinks.length,
        is_exclusive: formData.get("is_exclusive") === "on",
        platform: null,
        status: "approved",
        click_count: 0,
      },
    });
    await action(formData);
  }

  function handleMove(linkId: string, direction: "up" | "down") {
    startTransition(async () => {
      applyOptimistic({ type: "move", linkId, direction });
      await moveLink(pageId, linkId, direction);
    });
  }

  function handleDelete(linkId: string) {
    startTransition(async () => {
      applyOptimistic({ type: "delete", linkId });
      await deleteLink(linkId);
    });
  }

  return (
    <section>
      <h2 className="dash__section-title">Links</h2>

      <ul className="linkseditor__list">
        {optimisticLinks.map((link, i) => {
          const isPending = link.id.startsWith(OPTIMISTIC_ID_PREFIX);
          return (
            <li
              key={link.id}
              className="linkseditor__row"
              style={isPending ? { opacity: 0.55 } : undefined}
            >
              <div className="linkseditor__info">
                <span className="linkseditor__label">
                  {link.label}
                  {link.is_exclusive ? (
                    <span className="linkseditor__badge">18+</span>
                  ) : null}
                </span>
                <span className="linkseditor__url">{link.url}</span>
                <span className="linkseditor__clicks">
                  {isPending
                    ? "Adding…"
                    : `${link.click_count} ${link.click_count === 1 ? "click" : "clicks"}`}
                </span>
              </div>
              <div className="linkseditor__actions">
                <button
                  type="button"
                  disabled={isPending || i === 0}
                  onClick={() => handleMove(link.id, "up")}
                  aria-label="Move up"
                >
                  &uarr;
                </button>
                <button
                  type="button"
                  disabled={isPending || i === optimisticLinks.length - 1}
                  onClick={() => handleMove(link.id, "down")}
                  aria-label="Move down"
                >
                  &darr;
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDelete(link.id)}
                  aria-label="Remove"
                >
                  &times;
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {atLimit ? (
        <p className="authform__hint">
          You&apos;ve reached the {MAX_LINKS_PER_PAGE}-link limit. Remove one
          to add another.
        </p>
      ) : (
      <form className="linkseditor__form" action={handleSubmit}>
        <input type="hidden" name="page_id" value={pageId} />
        <input
          className="authform__input"
          name="label"
          placeholder="Label (e.g. Instagram)"
          required
          maxLength={LINK_LABEL_MAX_LENGTH}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <input
          className="authform__input"
          name="url"
          placeholder="e.g. x.com/yourname"
          type="text"
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          required
          maxLength={LINK_URL_MAX_LENGTH}
          value={url}
          onChange={(e) => {
            const next = e.target.value;
            setUrl(next);
            if (checkIsAdultPlatform(next)) setIsExclusive(true);
          }}
        />
        <label className="linkseditor__checkbox">
          <input
            type="checkbox"
            name="is_exclusive"
            checked={isExclusive}
            onChange={(e) => setIsExclusive(e.target.checked)}
          />
          18+ / exclusive (gated behind an age confirmation)
        </label>
        {adultPlatformDetected ? (
          <p className="authform__hint" style={{ marginTop: 4 }}>
            That link points to an age-restricted platform, so 18+ is required
            and has been checked for you.
          </p>
        ) : null}
        {state.error ? <p className="authform__error">{state.error}</p> : null}
        <button className="authform__submit" type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add link"}
        </button>
      </form>
      )}
    </section>
  );
}
