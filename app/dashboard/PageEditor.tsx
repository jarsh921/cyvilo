import type { MyPage } from "@/lib/dashboard/getMyPage";
import type { MySubscription } from "@/lib/subscription";
import type { MyReferralInfo } from "@/lib/dashboard/getMyReferralInfo";
import { isSubscriptionActive } from "@/lib/subscription";
import { PageDetailsForm } from "@/components/dashboard/PageDetailsForm";
import { LinksEditor } from "@/components/dashboard/LinksEditor";
import { PhotoUploader } from "@/components/dashboard/PhotoUploader";
import { SignOutButton } from "@/components/dashboard/SignOutButton";
import { DomainSettings } from "@/components/dashboard/DomainSettings";
import { SlugSettings } from "@/components/dashboard/SlugSettings";
import { BillingSettings } from "@/components/dashboard/BillingSettings";
import { AutoAttachDomain } from "@/components/dashboard/AutoAttachDomain";
import { AppearanceSettings } from "@/components/dashboard/AppearanceSettings";
import { LivePreviewPanel } from "@/components/dashboard/LivePreviewPanel";
import { ReferralSettings } from "@/components/dashboard/ReferralSettings";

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

  return (
    <div className="dash">
      <header className="dash__header">
        <div>
          <p className="authform__hint" style={{ margin: 0 }}>
            {page.slug}.{rootDomain}
          </p>
          <h1 className="dash__title">Your page</h1>
        </div>
        <SignOutButton />
      </header>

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
      />
      {canShowReferrals ? <ReferralSettings referralInfo={referralInfo} /> : null}
      <DomainSettings
        pageId={page.id}
        domains={page.domains}
        canUseCustomDomain={canUseCustomDomain}
      />
    </div>
  );
}
