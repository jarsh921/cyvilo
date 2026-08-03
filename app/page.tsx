import Link from "next/link";
import { Header } from "@/components/marketing/Header";
import { Footer } from "@/components/marketing/Footer";
import { ThemeCyclingPreview } from "@/components/marketing/ThemeCyclingPreview";

export default function MarketingHome() {
  return (
    <div className="mkt">
      <Link href="/login?mode=signup" className="promobar">
        <span className="promobar__text">First month free</span>
        <span className="promobar__code">XFREE</span>
        <span aria-hidden="true">&rarr;</span>
      </Link>
      <Header />

      <main>
        <section className="mkt__hero">
          <div className="mkt__herotext">
            <h1 className="mkt__wordmark">Cyvilo</h1>
            <p className="mkt__subhead">
              A real, branded page for your audience — built and audited for
              platform compliance.
            </p>
            <Link className="btn" href="/login?mode=signup">
              Create your page <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
          <ThemeCyclingPreview />
        </section>

        <section className="mkt__section mkt__section--alt">
          <div className="pspair">
            <div className="pspair__col">
              <h2 className="pspair__heading">The problem</h2>
              <ul className="pspair__list">
                <li>Link-in-bio platforms are getting flagged.</li>
                <li>You need a reliable way to funnel your audience.</li>
                <li>Custom websites are expensive to build and maintain.</li>
              </ul>
            </div>
            <div className="pspair__col">
              <h2 className="pspair__heading">The solution</h2>
              <ul className="pspair__list">
                <li>
                  A real, personal, branded page — not just a link
                  aggregator.
                </li>
                <li>A platform that&apos;s audited to ensure compliance.</li>
              </ul>
            </div>
          </div>
          <p className="pspair__statement">
            Protects your links, and protects your business.
          </p>
        </section>

        <section className="mkt__section">
          <ul className="difflist">
            <li className="difflist__item">
              <span className="difflist__tag">Isolated</span>
              <div>
                <p className="difflist__title">
                  Your own address, not a shared one.
                </p>
                <p className="difflist__body">
                  Every creator gets their own subdomain, with the option to
                  connect a domain you already own — your page&apos;s
                  standing is never tied to another creator&apos;s account.
                </p>
              </div>
            </li>
            <li className="difflist__item">
              <span className="difflist__tag">Screened</span>
              <div>
                <p className="difflist__title">
                  Every photo and word is reviewed before it&apos;s public.
                </p>
                <p className="difflist__body">
                  Automated moderation checks your page against platform
                  content guidelines before it publishes, so it&apos;s
                  compliant from the moment it goes live.
                </p>
              </div>
            </li>
          </ul>
        </section>

        <section className="mkt__cta">
          <h2 className="mkt__h2">
            Stop gambling your bio link on a tool that wasn&apos;t built for
            you.
          </h2>
          <Link className="btn" href="/login?mode=signup">
            Create your page <span aria-hidden="true">&rarr;</span>
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
