import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/LegalLayout";

export const metadata: Metadata = {
  title: "Privacy Policy — Cyvilo",
};

const EFFECTIVE_DATE = "July 26, 2026";
const COMPANY_NAME = "Xclusive Access LLC";
const CONTACT_EMAIL = "privacy@cyvilo.com";

export default function PrivacyPage() {
  return (
    <LegalLayout title="Privacy Policy" effectiveDate={EFFECTIVE_DATE}>
      <p>
        This Privacy Policy explains how {COMPANY_NAME} (&quot;Cyvilo,&quot;
        &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) collects, uses,
        and shares information when you use Cyvilo, either as a creator with
        an account or as a visitor to a creator&apos;s Cyvilo page.
      </p>

      <h2>1. Information We Collect</h2>
      <p>
        <strong>Account information.</strong> When you create a Cyvilo
        account, we collect your email address and, if you choose a
        password login, a securely hashed password. We never see or store
        your password in plain text.
      </p>
      <p>
        <strong>Page content.</strong> The photo, display name, tagline,
        specialties, and links you add to your page.
      </p>
      <p>
        <strong>Billing information.</strong> If you subscribe, our payment
        processor, Stripe, collects and processes your payment card details
        directly. We do not receive or store your full card number; we
        receive limited billing metadata (such as subscription status and
        renewal dates) from Stripe.
      </p>
      <p>
        <strong>Usage data.</strong> We record when a link on your page is
        clicked (to show you basic analytics) and log moderation decisions
        made about your content. We may also collect standard technical
        data such as IP address and browser type for security, rate
        limiting, and abuse prevention.
      </p>
      <p>
        <strong>Domain information.</strong> If you connect or purchase a
        custom domain, we process the domain name and associated DNS
        verification records.
      </p>

      <h2>2. How We Use Information</h2>
      <ul>
        <li>To create and operate your account and page;</li>
        <li>
          To screen photos and text against our content standards before
          they&apos;re published;
        </li>
        <li>To process subscription payments and manage billing;</li>
        <li>
          To show you basic analytics about your page (such as link click
          counts);
        </li>
        <li>
          To detect, prevent, and respond to fraud, abuse, or violations of
          our Terms of Service;
        </li>
        <li>To communicate with you about your account or the Service.</li>
      </ul>

      <h2>3. Who We Share Information With</h2>
      <p>
        We do not sell your personal information. We share information only
        with the service providers necessary to operate Cyvilo, including:
      </p>
      <ul>
        <li>
          <strong>Supabase</strong> — authentication and database hosting;
        </li>
        <li>
          <strong>Vercel</strong> — application hosting, file storage for
          uploaded photos, and domain management;
        </li>
        <li>
          <strong>Stripe</strong> — payment processing and subscription
          billing;
        </li>
        <li>
          <strong>Sightengine and/or OpenAI</strong> — automated content
          moderation of uploaded photos and text, when active;
        </li>
        <li>
          <strong>Domain registrars</strong> — if you connect or purchase a
          custom domain.
        </li>
      </ul>
      <p>
        Each of these providers processes information under its own privacy
        policy and only for the purposes described above. We may also
        disclose information if required by law or to protect the rights,
        safety, or property of Cyvilo, our users, or others.
      </p>

      <h2>4. Cookies</h2>
      <p>
        We use a small number of essential cookies to keep you signed in
        and to keep your dashboard session working. We do not use
        third-party advertising cookies or trackers.
      </p>

      <h2>5. Data Retention</h2>
      <p>
        We retain account and page information for as long as your account
        is active. Moderation decision records are retained as an audit
        trail even after content is edited or removed. If you delete your
        account, we will delete or anonymize your personal information
        within a reasonable time, except where we are required to retain it
        for legal, billing, or fraud-prevention purposes.
      </p>

      <h2>6. Your Rights</h2>
      <p>
        Depending on where you live, you may have rights to access, correct,
        delete, or export your personal information, or to object to or
        restrict certain processing. To exercise any of these rights,
        contact us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. You can also
        update or delete most of your page content directly from your
        dashboard at any time.
      </p>

      <h2>7. Children&apos;s Privacy</h2>
      <p>
        Cyvilo is not directed to, and is not intended for use by, anyone
        under 18. We do not knowingly collect personal information from
        anyone under 18. If you believe a person under 18 has provided us
        with personal information, contact us and we will take steps to
        delete it.
      </p>

      <h2>8. Data Security</h2>
      <p>
        We use industry-standard measures — including encrypted connections,
        access controls, and row-level database security — to protect the
        information we hold. No method of transmission or storage is
        perfectly secure, and we cannot guarantee absolute security.
      </p>

      <h2>9. International Users</h2>
      <p>
        Our service providers may process and store information in the
        United States and other countries. By using Cyvilo, you consent to
        this transfer and processing.
      </p>

      <h2>10. Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. If we make
        material changes, we will update the &quot;Last updated&quot; date
        above.
      </p>

      <h2>11. Contact</h2>
      <p>
        Questions about this Privacy Policy can be sent to{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalLayout>
  );
}
