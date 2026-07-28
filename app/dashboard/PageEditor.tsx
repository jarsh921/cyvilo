import type { MyPage } from "@/lib/dashboard/getMyPage";
import type { MySubscription } from "@/lib/subscription";
import type { MyReferralInfo } from "@/lib/dashboard/getMyReferralInfo";
import { isSubscriptionActive } from "@/lib/subscription";
import { PageDetailsForm } from "@/components/dashboard/PageDetailsForm";
import { LinksEditor } from "@/components/dashboard/LinksEditor";
import { PhotoUploader } from "@/components/dashboard/PhotoUploader";
import { DomainSettings } from "@/components/dashboard/DomainSettings";
import { SlugSettings } from "@/components/dashboard/SlugSettings";
import { BillingSettings } from "@/components/dashboard/BillingSettings";
import { AutoAttachDomain } from "@/components/dashboard/AutoAttachDomain";
import { AppearanceSettings } from "@/components/dashboard/AppearanceSettings";
import { LivePreviewPanel } from "@/components/dashboard/LivePreviewPanel";
import { ReferralSettings } from "@/components/dashboard/ReferralSettings";

// Custom domain is additive, not a replacement -- the subdomain keeps
// working even once a custom domain is verified, so a verified domain is
// just the nicer of two live addresses, not a swap.
function buildLiveUrl(slug: string, domains: MyPage["domains"]): string {
  const verified = domains.find((d) => d.verification_status === "verified");
  if (verified) return `https://${verified.domain}`;

  const appUrl = new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://example.com");
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? appUrl.hostname;
  appUrl.hostname = `${slug}.${rootDomain}`;
  return appUrl.toString().replace(/\/$/, "");
}

export function PageEditor({
  page,
  subscription,
  referralInfo,
}: {
  page: MyPage;
  subscription: MySubscription | null;
  referralInfo: MyReferralInfo | null;
}) {
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "yourplatform.com";
  const canUseCustomDomain = isSubscriptionActive(subscription);
  // Referral credit is funded by paying subscribers -- showing the program
  // before someone's actually published and paid would advertise a reward
  // they can't earn yet, and invites confusion about why sharing "isn't
  // working."
  const canShowReferrals = page.status === "published" && isSubscriptionActive(subscription);
  const liveUrl = buildLiveUrl(page.slug, page.domains);

  return (
    <div className="dash">
      <div>
        <p className="authform__hint" style={{ margin: 0 }}>
          {page.slug}.{rootDomain}
        </p>
        <h1 className="dash__title">Your page</h1>
      </div>

      <AutoAttachDomain pageId={page.id} />

      <SlugSettings pageId={page.id} slug={page.slug} rootDomain={rootDomain} />
      <PageDetailsForm page={page} />
      <LinksEditor pageId={page.id} links={page.links} />

      <section>
        <h2 className="dash__section-title">Photo</h2>
        <PhotoUploader pageId={page.id} currentPhotoUrl={page.photo_url} />
      </section>

      <AppearanceSettings page={page} />
      <LivePreviewPanel />

      <BillingSettings
        subscription={subscription}
        pageId={page.id}
        pageStatus={page.status}
        hasPhoto={!!page.photo_url}
        liveUrl={liveUrl}
      />
      {canShowReferrals ? <ReferralSettings referralInfo={referralInfo} /> : null}
      <DomainSettings
        pageId={page.id}
        slug={page.slug}
        rootDomain={rootDomain}
        domains={page.domains}
        canUseCustomDomain={canUseCustomDomain}
      />
    </div>
  );
}
