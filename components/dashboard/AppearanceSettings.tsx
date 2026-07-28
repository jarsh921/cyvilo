"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { updateAppearance, type FormState } from "@/app/dashboard/actions";
import { THEMES, getTheme } from "@/lib/themes/registry";
import type { MyPage } from "@/lib/dashboard/getMyPage";
import { broadcastPreviewUpdate } from "@/lib/dashboard/previewBroadcast";

const initialState: FormState = { error: null };

export function AppearanceSettings({ page }: { page: MyPage }) {
  const [state, dispatch, actionPending] = useActionState(updateAppearance, initialState);
  const [isTransitionPending, startTransition] = useTransition();
  const [selectedTheme, setSelectedTheme] = useState(page.theme);
  const [accentColor, setAccentColor] = useState(page.accent_color);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pending = actionPending || isTransitionPending;
  const current = getTheme(selectedTheme);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function save(theme: string, color: string) {
    const formData = new FormData();
    formData.set("page_id", page.id);
    formData.set("theme", theme);
    formData.set("accent_color", color);
    startTransition(() => {
      dispatch(formData);
    });
  }

  return (
    <section>
      <h2 className="dash__section-title">Appearance</h2>

      <label className="authform__label" htmlFor="theme-dropdown">
        Theme
      </label>
      <div className="themedropdown" ref={dropdownRef} id="theme-dropdown">
        <button
          type="button"
          className="themedropdown__trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="themedropdown__dot" style={{ background: current.palette.accent }} />
          <span>{current.name}</span>
          <span className="themedropdown__caret" aria-hidden="true">
            &#9662;
          </span>
        </button>
        {open ? (
          <ul className="themedropdown__list" role="listbox">
            {THEMES.map((t) => (
              <li key={t.id} role="option" aria-selected={t.id === selectedTheme}>
                <button
                  type="button"
                  className="themedropdown__option"
                  onClick={() => {
                    setSelectedTheme(t.id);
                    setAccentColor(t.palette.accent);
                    broadcastPreviewUpdate({ theme: t.id, accentColor: t.palette.accent });
                    save(t.id, t.palette.accent);
                    setOpen(false);
                  }}
                >
                  <span className="themedropdown__dot" style={{ background: t.palette.accent }} />
                  <span>{t.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {/* Accent color override hidden for now -- theme selection already sets
          a matching default; bring this back if we add more customization. */}

      {state.error ? (
        <p className="authform__error" style={{ marginTop: 10 }}>
          {state.error}
        </p>
      ) : (
        <p className="authform__hint" style={{ marginTop: 10 }}>
          {pending ? "Saving…" : " "}
        </p>
      )}
    </section>
  );
}
