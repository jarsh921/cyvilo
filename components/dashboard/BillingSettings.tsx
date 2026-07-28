"use client";

import { useState, useTransition } from "react";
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

export function BillingSettings({
  subscription,
  pageId,
  pageStatus,
  hasPhoto,
}: {
  subscription: MySubscription | null;
  pageId: string;
  pageStatus: string;
  hasPhoto: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [customDomain, setCustomDomain] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const active = isSubscriptionActive(subscription);
  const isPublished = pageStatus === "published";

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
              className={`domainrow__status ${active ? "domainrow__status--ok" : ""}`}
            >
              {isPublished ? "Live" : "Draft"}
            </span>
          </div>
          {subscription.cancel_at_period_end && subscription.current_period_end ? (
            <p className="authform__hint" style={{ marginTop: 10 }}>
              Cancels on {new Date(subscription.current_period_end).toLocaleDateString()}.
            </p>
          ) : null}
          {!isPublished && !hasPhoto ? (
            <p className="authform__hint" style={{ marginTop: 10 }}>
              Add a photo above before publishing.
            </p>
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
          </div>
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
