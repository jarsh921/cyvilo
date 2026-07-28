"use client";

import { useRef, useState } from "react";
import type { MyReferralInfo } from "@/lib/dashboard/getMyReferralInfo";

export function ReferralSettings({ referralInfo }: { referralInfo: MyReferralInfo | null }) {
  const [linkCopied, setLinkCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const linkInputRef = useRef<HTMLInputElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);

  if (!referralInfo?.referralCode) return null;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const referralLink = `${appUrl}/login?mode=signup&ref=${referralInfo.referralCode}`;

  // navigator.clipboard needs a secure context (HTTPS, or the literal host
  // "localhost") -- it's silently unavailable on plain-HTTP dev hosts like
  // lvh.me, which is why "Copy" did nothing there. Fall back to the old
  // select + execCommand path (works everywhere, deprecated but universal)
  // whenever the modern API isn't there.
  async function copy(
    text: string,
    inputEl: HTMLInputElement | null,
    setCopied: (v: boolean) => void
  ) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else if (inputEl) {
        inputEl.focus();
        inputEl.select();
        document.execCommand("copy");
      } else {
        return;
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable -- the value is still visible/selectable
    }
  }

  return (
    <section>
      <h2 className="dash__section-title">Referrals</h2>
      <div className="domainrow">
        <p className="authform__hint" style={{ margin: 0 }}>
          Share your link. When someone signs up with it and subscribes,
          they get 50% off their first month, and you get 50% off your next
          one — every referral stacks another discounted month.
        </p>

        <label className="authform__label" htmlFor="referral-link" style={{ marginTop: 16 }}>
          Your referral link
        </label>
        <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
          <input
            className="authform__input"
            id="referral-link"
            ref={linkInputRef}
            readOnly
            value={referralLink}
            onFocus={(e) => e.target.select()}
            style={{ flex: 1 }}
          />
          <button
            type="button"
            className="authform__submit"
            style={{ marginTop: 0, flexShrink: 0 }}
            onClick={() => copy(referralLink, linkInputRef.current, setLinkCopied)}
          >
            {linkCopied ? "Copied" : "Copy"}
          </button>
        </div>

        <label className="authform__label" htmlFor="referral-code" style={{ marginTop: 16 }}>
          Your referral code
        </label>
        <p className="authform__hint" style={{ margin: "4px 0 0" }}>
          They can paste this in at checkout instead of using the link.
        </p>
        <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
          <input
            className="authform__input"
            id="referral-code"
            ref={codeInputRef}
            readOnly
            value={referralInfo.referralCode}
            onFocus={(e) => e.target.select()}
            style={{ flex: 1 }}
          />
          <button
            type="button"
            className="authform__submit"
            style={{ marginTop: 0, flexShrink: 0 }}
            onClick={() => copy(referralInfo.referralCode!, codeInputRef.current, setCodeCopied)}
          >
            {codeCopied ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="domainrow__header" style={{ marginTop: 16 }}>
          <span className="domainrow__name">
            {referralInfo.pendingDiscountMonths > 0
              ? `${referralInfo.pendingDiscountMonths} month${referralInfo.pendingDiscountMonths === 1 ? "" : "s"} of 50% off queued`
              : "No discounted months queued"}
          </span>
          <span className="domainrow__status">
            {referralInfo.referredCount} referral{referralInfo.referredCount === 1 ? "" : "s"}
          </span>
        </div>
      </div>
    </section>
  );
}
