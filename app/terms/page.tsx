import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/LegalLayout";

export const metadata: Metadata = {
  title: "Terms of Service — Cyvilo",
};

const EFFECTIVE_DATE = "July 26, 2026";
const COMPANY_NAME = "Xclusive Access LLC";
const CONTACT_EMAIL = "legal@cyvilo.com";

export default function TermsPage() {
  return (
    <LegalLayout title="Terms of Service" effectiveDate={EFFECTIVE_DATE}>
      <p>
        These Terms of Service (&quot;Terms&quot;) govern your access to and
        use of Cyvilo (the &quot;Service&quot;), operated by {COMPANY_NAME}{" "}
        (&quot;Cyvilo,&quot; &quot;we,&quot; &quot;us,&quot; or
        &quot;our&quot;). By creating an account, publishing a page, or
        otherwise using the Service, you agree to these Terms. If you do not
        agree, do not use the Service.
      </p>

      <h2>1. Eligibility</h2>
      <p>
        You must be at least 18 years old to create an account or publish a
        page on Cyvilo. By registering, you represent that you meet this
        requirement and that all information you provide is accurate.
      </p>

      <h2>2. What Cyvilo Is</h2>
      <p>
        Cyvilo lets creators build a single page — a photo, name, tagline,
        and a list of links — that visitors can use to find a creator&apos;s
        other profiles and destinations. Cyvilo hosts only the content you
        upload to your Cyvilo page directly (your photo, display name,
        tagline, and link labels); it does not host the content found at any
        destination your links point to.
      </p>

      <h2>3. Your Account</h2>
      <p>
        You are responsible for maintaining the confidentiality of your
        account credentials and for all activity under your account. Notify
        us immediately if you suspect unauthorized access. Each creator may
        maintain one Cyvilo page.
      </p>

      <h2>4. Content Standards</h2>
      <p>
        Every photo, name, tagline, and link label published on Cyvilo must
        comply with our content standards. In short: your public Cyvilo page
        must remain safe-for-work. This means no explicit, sexually
        suggestive, or otherwise adult imagery or language anywhere on the
        page itself, regardless of what your linked destinations contain.
      </p>
      <p>
        We enforce this automatically: photos are screened by an automated
        moderation system before publishing, and text (your display name,
        tagline, and link labels) is checked against a content filter. We
        may reject, remove, or unpublish content that violates these
        standards, with or without notice, and may suspend or terminate
        accounts for repeated or serious violations.
      </p>
      <p>
        You are solely responsible for the content of the destinations your
        links point to, including ensuring that any such destination
        complies with applicable law and with the terms of service of any
        platform (such as a social media platform) where you share your
        Cyvilo page link.
      </p>

      <h2>5. Age-Gated Links</h2>
      <p>
        Cyvilo lets you mark a link as age-restricted (&quot;18+&quot;).
        When a visitor clicks an age-restricted link, we show them a
        confirmation screen asking them to confirm they are 18 or older
        before continuing to your linked destination.
      </p>
      <p>
        <strong>
          This confirmation is a self-attestation, not independent age
          verification.
        </strong>{" "}
        We do not verify a visitor&apos;s age through any government ID,
        database check, or other independent means. You are responsible for
        understanding and complying with any age-verification or
        age-assurance laws that apply to you in the jurisdictions where your
        content or audience is located.
      </p>

      <h2>6. Subscriptions &amp; Billing</h2>
      <p>
        Publishing a page requires an active paid subscription. Subscriptions
        are billed in advance on a recurring basis through our payment
        processor, Stripe, and automatically renew until cancelled. You can
        manage or cancel your subscription at any time from your dashboard.
        If your subscription lapses or payment fails, your page is
        automatically taken down (unpublished) until the subscription is
        reactivated — your page content and settings are preserved.
      </p>
      <p>
        Except where required by law, payments are non-refundable, including
        for partial billing periods.
      </p>

      <h2>7. Custom Domains</h2>
      <p>
        If your plan includes custom domain support, you may connect a
        domain you already own, or purchase one through our domain
        marketplace integration. If you purchase a domain through Cyvilo,
        you — not Cyvilo — are the registrant of record; the domain remains
        yours if you cancel your Cyvilo subscription. You are responsible
        for your domain&apos;s registration fees, renewal, and compliance
        with your domain registrar&apos;s and registry&apos;s own terms.
      </p>

      <h2>8. Content You Provide; License to Us</h2>
      <p>
        You retain ownership of the photos and text you upload to Cyvilo.
        By uploading content, you grant us a non-exclusive, worldwide,
        royalty-free license to host, store, display, and transmit that
        content solely as necessary to operate and provide the Service to
        you and your page&apos;s visitors. You represent that you own or
        have the necessary rights to the content you upload.
      </p>

      <h2>9. Prohibited Uses</h2>
      <p>You agree not to use Cyvilo to:</p>
      <ul>
        <li>
          Upload or link to content involving minors in any sexualized
          context, non-consensual content, or any illegal content;
        </li>
        <li>
          Impersonate another person or misrepresent your affiliation with
          any person or entity;
        </li>
        <li>
          Attempt to circumvent, disable, or interfere with our content
          moderation, security, or rate-limiting systems;
        </li>
        <li>
          Use the Service in a way that violates any applicable law or the
          rights of a third party.
        </li>
      </ul>

      <h2>10. Third-Party Links &amp; Sites</h2>
      <p>
        Cyvilo pages link out to third-party sites and services that we do
        not control and are not responsible for, including any content,
        products, or services offered there. Visiting a linked destination
        is at your own risk and subject to that destination&apos;s own terms
        and privacy practices.
      </p>

      <h2>11. Suspension &amp; Termination</h2>
      <p>
        We may suspend or terminate your account or unpublish your page at
        any time, with or without notice, if we believe you have violated
        these Terms, applicable law, or if we determine it necessary to
        protect the Service or other users. You may stop using the Service
        and cancel your subscription at any time.
      </p>

      <h2>12. Disclaimers</h2>
      <p>
        The Service is provided &quot;as is&quot; and &quot;as
        available,&quot; without warranties of any kind, express or implied.
        We do not guarantee that your page will avoid detection, flagging,
        or removal by any third-party platform (including social media
        platforms), and we make no guarantee about the outcome of using
        Cyvilo in connection with any other platform&apos;s policies.
      </p>

      <h2>13. Limitation of Liability</h2>
      <p>
        To the maximum extent permitted by law, {COMPANY_NAME} will not be
        liable for any indirect, incidental, special, consequential, or
        punitive damages, or any loss of profits, revenue, or data, arising
        from your use of the Service.
      </p>

      <h2>14. Indemnification</h2>
      <p>
        You agree to indemnify and hold {COMPANY_NAME} harmless from any
        claims, damages, or expenses arising from your content, your use of
        the Service, or your violation of these Terms.
      </p>

      <h2>15. Changes to These Terms</h2>
      <p>
        We may update these Terms from time to time. If we make material
        changes, we will update the &quot;Last updated&quot; date above.
        Continued use of the Service after changes take effect constitutes
        acceptance of the revised Terms.
      </p>

      <h2>16. Governing Law</h2>
      <p>
        These Terms are governed by the laws of the United States and the
        state in which {COMPANY_NAME} is organized, without regard to
        conflict-of-law principles.
      </p>

      <h2>17. Contact</h2>
      <p>
        Questions about these Terms can be sent to{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalLayout>
  );
}
