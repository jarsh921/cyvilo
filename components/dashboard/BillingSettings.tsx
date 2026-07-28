"use client";

import { useRef, useState, useTransition } from "react";
import { createCheckoutUrl, createPortalUrl } from "@/app/dashboard/billingActions";
import { togglePublish } from "@/app/dashboard/actions";
import type { MySubscription } from "@/lib/subscription";
import { isSubscriptionActive } from "@/lib/subscription";
import { CUSTOM_DOMAIN_MAX_LENGTH } from "@/lib/validation";

const PLAN_LABEL: Record<string, string> = {
  subdomain: "Standard",
  custom_domain: "Standard",
  standard: "Standard",
};

function subscriptionStatusLabel(sub: MySubscription): string {
  const date = sub.current_period_end
    ? new Date(sub.current_period_end).toLocaleDateString()
    : null;

  switch (sub.status) {
    case "trialing":
      if (!date) return "Trial";
      return sub.cancel_at_period_end ? `Trial, ends ${date}` : `Trial, converts to paid ${date}`;
    case "active":
      if (!date) return "Active";
      return sub.cancel_at_period_end ? `Active, expiring ${date}` : `Active, auto-renewing ${date}`;
    case "past_due":
      return "Active, payment past due";
    case "canceled":
      return "Canceled";
    case "unpaid":
      return "Unpaid";
    case "incomplete":
    case "incomplete_expired":
      return "Incomplete";
    default:
      return sub.status;
  }
}

export function BillingSettings({
  subscription,
  pageId,
  pageStatus,
  hasPhoto,
  liveUrl,
}: {
  subscription: MySubscription | null;
  pageId: string;
  pageStatus: string;
  hasPhoto: boolean;
  liveUrl: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [customDomain, setCustomDomain] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [copied, setCopied] = useState(false);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const active = isSubscriptionActive(subscription);
  const isPublished = pageStatus === "published";
  // The public page independently requires status "published" AND an
  // active/trialing subscription (see lib/tenant/getPage.ts) -- a lapsed
  // subscription takes the page down for visitors even if pages.status
  // still says "published" (canceling via Stripe doesn't itself flip that
  // column). Without this, the dashboard could keep showing "Live" and
  // the copyable live-link box for a page nobody can actually reach.
  const isLive = isPublished && active;

  // navigator.clipboard needs a secure context (HTTPS, or the literal host
  // "localhost") -- silently unavailable on plain-HTTP dev hosts like
  // lvh.me. Fall back to select + execCommand, same as the referral link
  // copy buttons.
  async function copyLiveUrl() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(liveUrl);
      } else if (urlInputRef.current) {
        urlInputRef.current.focus();
        urlInputRef.current.select();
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

  function goToCheckout() {
    setError(null);
    startTransition(async () => {
      const { url, error } = await createCheckoutUrl(
        customDomain || undefined,
        referralCode || undefined
      );
      if (error || !url) {
        setError(error ?? "Could not start checkout.");
        return;
      }
      window.location.href = url;
    });
  }

  function goToPortal() {
    setError(null);
    startTransition(async () => {
      const { url, error } = await createPortalUrl();
      if (error || !url) {
        setError(error ?? "Could not open billing portal.");
        return;
      }
      window.location.href = url;
    });
  }

  return (
    <section>
      <h2 className="dash__section-title">Billing</h2>

      {subscription ? (
        <div className="domainrow">
          <div className="domainrow__header">
            <span className="domainrow__name">{PLAN_LABEL[subscription.plan] ?? subscription.plan}</span>
            <span
              className={`domainrow__status ${isLive ? "domainrow__status--ok" : ""}`}
            >
              {isLive ? "Live" : isPublished ? "Inactive" : "Draft"}
            </span>
          </div>
          {isPublished && !active ? (
            <p className="authform__hint" style={{ marginTop: 10 }}>
              Your subscription isn&apos;t active, so this page isn&apos;t
              reachable by visitors right now, even though it&apos;s marked
              published.
            </p>
          ) : null}
          {!isPublished && !hasPhoto ? (
            <p className="authform__hint" style={{ marginTop: 10 }}>
              Add a photo above before publishing.
            </p>
          ) : null}
          {isLive ? (
            <div className="livelink">
              <input
                ref={urlInputRef}
                className="livelink__url"
                value={liveUrl}
                readOnly
                onFocus={(e) => e.target.select()}
              />
              <button type="button" className="livelink__copy" onClick={copyLiveUrl}>
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          ) : null}
          <div className="domainrow__actions">
            <button
              type="button"
              className="authform__submit"
              style={{ marginTop: 0 }}
              disabled={pending || (!isPublished && !hasPhoto)}
              onClick={() =>
                startTransition(() => togglePublish(pageId, !isPublished))
              }
            >
              {pending ? "…" : isPublished ? "Unpublish" : "Publish"}
            </button>
            <button
              type="button"
              className="authform__switch"
              disabled={pending}
              onClick={goToPortal}
            >
              Manage billing
            </button>
            <span className="authform__hint" style={{ marginTop: 0 }}>
              {subscriptionStatusLabel(subscription)}
            </span>
          </div>
          {!isPublished && active ? (
            <p className="authform__error" style={{ marginTop: 10 }}>
              You&apos;re still being billed for this plan, but your page is
              hidden and nobody can see it. Click Publish above to make it
              live.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="domainrow">
          <div className="domainrow__header">
            <span className="domainrow__name">Cyvilo — $9.99/mo</span>
          </div>
          <p className="authform__hint" style={{ marginTop: 8 }}>
            Publish your page on your free platform subdomain, with the
            option to connect your own domain any time.
          </p>

          <p className="authform__hint" style={{ marginTop: 16 }}>
            Already own a domain? Enter it here and it&apos;ll be connected
            automatically once you subscribe.
          </p>
          <input
            className="authform__input"
            id="checkout-domain"
            aria-label="Custom domain (optional)"
            placeholder="yourname.com"
            maxLength={CUSTOM_DOMAIN_MAX_LENGTH}
            value={customDomain}
            onChange={(e) => setCustomDomain(e.target.value)}
            style={{ marginTop: 8 }}
          />

          <p className="authform__hint" style={{ marginTop: 16 }}>
            Have a referral code?
          </p>
          <input
            className="authform__input"
            id="checkout-referral"
            aria-label="Referral code (optional)"
            placeholder="Referral code"
            value={referralCode}
            onChange={(e) => setReferralCode(e.target.value)}
            style={{ marginTop: 8 }}
          />

          <div className="domainrow__actions" style={{ marginTop: 16 }}>
            <button
              type="button"
              className="authform__submit"
              style={{ marginTop: 0 }}
              disabled={pending}
              onClick={goToCheckout}
            >
              {pending ? "…" : "Publish"}
            </button>
          </div>
        </div>
      )}

      {error ? <p className="authform__error">{error}</p> : null}
    </section>
  );
}
