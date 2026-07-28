"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { updatePageDetails, type FormState } from "@/app/dashboard/actions";
import type { MyPage } from "@/lib/dashboard/getMyPage";
import { DISPLAY_NAME_MAX_LENGTH, TAGLINE_MAX_LENGTH } from "@/lib/validation";
import { broadcastPreviewUpdate } from "@/lib/dashboard/previewBroadcast";

const initialState: FormState = { error: null };
const AUTOSAVE_DELAY_MS = 900;

export function PageDetailsForm({ page }: { page: MyPage }) {
  const [state, dispatch, actionPending] = useActionState(updatePageDetails, initialState);
  const [isTransitionPending, startTransition] = useTransition();
  const [displayName, setDisplayName] = useState(page.display_name);
  const [tagline, setTagline] = useState(page.tagline ?? "");
  const [saved, setSaved] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = actionPending || isTransitionPending;

  useEffect(() => {
    if (state === initialState) return;
    setSaved(!state.error);
  }, [state]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  function scheduleSave(nextDisplayName: string, nextTagline: string) {
    setSaved(false);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      const formData = new FormData();
      formData.set("page_id", page.id);
      formData.set("display_name", nextDisplayName);
      formData.set("tagline", nextTagline);
      startTransition(() => {
        dispatch(formData);
      });
    }, AUTOSAVE_DELAY_MS);
  }

  let statusText = " ";
  if (pending) statusText = "Saving…";
  else if (saved) statusText = "Saved";

  return (
    <section>
      <h2 className="dash__section-title">Page details</h2>
      <div className="authform">
        <label className="authform__label" htmlFor="display_name">
          Display name
        </label>
        <input
          className="authform__input"
          id="display_name"
          name="display_name"
          value={displayName}
          required
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          onChange={(e) => {
            const value = e.target.value;
            setDisplayName(value);
            broadcastPreviewUpdate({ displayName: value });
            scheduleSave(value, tagline);
          }}
        />

        <label className="authform__label" htmlFor="tagline">
          Tagline
        </label>
        <input
          className="authform__input"
          id="tagline"
          name="tagline"
          value={tagline}
          maxLength={TAGLINE_MAX_LENGTH}
          placeholder="Optional short line under your name"
          onChange={(e) => {
            const value = e.target.value;
            setTagline(value);
            broadcastPreviewUpdate({ tagline: value });
            scheduleSave(displayName, value);
          }}
        />

        {state.error ? (
          <p className="authform__error">{state.error}</p>
        ) : (
          <p className="authform__hint" style={{ marginTop: 8 }}>
            {statusText}
          </p>
        )}
      </div>
    </section>
  );
}
