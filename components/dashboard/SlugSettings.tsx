"use client";

import { useActionState, useState } from "react";
import { changeSlug, type FormState } from "@/app/dashboard/actions";
import { SLUG_MAX_LENGTH } from "@/lib/slug";

const initialState: FormState = { error: null };

export function SlugSettings({
  pageId,
  slug,
  rootDomain,
}: {
  pageId: string;
  slug: string;
  rootDomain: string;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(changeSlug, initialState);

  if (!editing) {
    return (
      <section>
        <h2 className="dash__section-title">Page address</h2>
        <p className="authform__hint" style={{ margin: 0 }}>
          {slug}.{rootDomain}
        </p>
        <button
          type="button"
          className="authform__switch"
          style={{ marginLeft: 0, textAlign: "left" }}
          onClick={() => setEditing(true)}
        >
          Change address
        </button>
      </section>
    );
  }

  return (
    <section>
      <h2 className="dash__section-title">Page address</h2>
      <form className="authform" action={action}>
        <input type="hidden" name="page_id" value={pageId} />
        <label className="authform__label" htmlFor="new-slug">
          New address
        </label>
        <input
          className="authform__input"
          id="new-slug"
          name="slug"
          defaultValue={slug}
          required
          pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]"
          maxLength={SLUG_MAX_LENGTH}
          title="3-30 lowercase letters, numbers, or hyphens, starting and ending with a letter or number."
          autoComplete="off"
          onChange={(e) => {
            const input = e.currentTarget;
            const { selectionStart, selectionEnd } = input;
            input.value = input.value.toLowerCase();
            input.setSelectionRange(selectionStart, selectionEnd);
          }}
        />
        <p className="authform__hint" style={{ marginTop: 4 }}>
          Changing this breaks any links you&apos;ve already shared to {slug}.
          {rootDomain}.
        </p>
        {state.error ? <p className="authform__error">{state.error}</p> : null}
        <div style={{ display: "flex", gap: 16, marginTop: 22 }}>
          <button className="authform__submit" style={{ marginTop: 0 }} type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save address"}
          </button>
          <button
            type="button"
            className="authform__switch"
            onClick={() => setEditing(false)}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
