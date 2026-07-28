"use client";

import { useActionState, useRef, useState } from "react";
import { submitContactMessage, type ContactActionState } from "./actions";
import { CONTACT_SUBJECT_MAX_LENGTH, CONTACT_MESSAGE_MAX_LENGTH } from "@/lib/validation";

const initialState: ContactActionState = { error: null };
const MAX_ATTACHMENTS = 3;

export function ContactForm() {
  const [state, action, pending] = useActionState(submitContactMessage, initialState);
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []).slice(0, MAX_ATTACHMENTS);
    setFiles(chosen);
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  if (state.success) {
    return (
      <div className="authform">
        <h1 className="authform__heading">Message sent</h1>
        <p className="authform__hint" style={{ textAlign: "center" }}>
          Thanks — we&apos;ll get back to you at the email you provided.
        </p>
      </div>
    );
  }

  return (
    <form
      className="authform"
      action={(formData: FormData) => {
        formData.delete("attachments");
        for (const file of files) formData.append("attachments", file);
        return action(formData);
      }}
    >
      <h1 className="authform__heading">Contact us</h1>

      <label className="authform__label" htmlFor="email">
        Your email
      </label>
      <input
        className="authform__input"
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
      />

      <label className="authform__label" htmlFor="subject">
        Subject
      </label>
      <input
        className="authform__input"
        id="subject"
        name="subject"
        type="text"
        required
        maxLength={CONTACT_SUBJECT_MAX_LENGTH}
      />

      <label className="authform__label" htmlFor="message">
        Message
      </label>
      <textarea
        className="authform__input authform__textarea"
        id="message"
        name="message"
        required
        maxLength={CONTACT_MESSAGE_MAX_LENGTH}
        rows={6}
      />

      <label className="authform__label" htmlFor="attachments">
        Attachments (optional)
      </label>
      <input
        ref={fileInputRef}
        className="authform__file"
        id="attachments"
        type="file"
        multiple
        onChange={handleFileChange}
      />
      <p className="authform__hint" style={{ marginTop: 4 }}>
        Screenshots, screen recordings, or log files — up to {MAX_ATTACHMENTS} files, 5MB each.
      </p>
      {files.length > 0 ? (
        <ul className="authform__filelist">
          {files.map((file, i) => (
            <li key={`${file.name}-${i}`}>
              <span>{file.name}</span>
              <button type="button" onClick={() => removeFile(i)} aria-label={`Remove ${file.name}`}>
                &times;
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {state.error ? <p className="authform__error">{state.error}</p> : null}

      <button className="authform__submit" type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
