"use client";

import { useActionState } from "react";
import { createPage, type FormState } from "./actions";
import { SLUG_MAX_LENGTH } from "@/lib/slug";
import { DISPLAY_NAME_MAX_LENGTH } from "@/lib/validation";

const initialState: FormState = { error: null };

export function CreatePageForm() {
  const [state, action, pending] = useActionState(createPage, initialState);

  return (
    <form className="authform" action={action}>
      <label className="authform__label" htmlFor="slug">
        Your page name
      </label>
      <input
        className="authform__input"
        id="slug"
        name="slug"
        placeholder="yourname"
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
        yourname.{process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "yourplatform.com"}
      </p>

      <label className="authform__label" htmlFor="display_name">
        Display name
      </label>
      <input
        className="authform__input"
        id="display_name"
        name="display_name"
        placeholder="How fans should see your name"
        required
        maxLength={DISPLAY_NAME_MAX_LENGTH}
      />

      {state.error ? <p className="authform__error">{state.error}</p> : null}

      <button className="authform__submit" type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create my page"}
      </button>
    </form>
  );
}
