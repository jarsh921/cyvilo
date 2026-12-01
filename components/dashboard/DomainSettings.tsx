"use client";

import { useActionState, useTransition } from "react";
import {
  addCustomDomain,
  checkDomainVerification,
  removeCustomDomain,
  type FormState,
} from "@/app/dashboard/domainActions";
import type { MyDomain } from "@/lib/dashboard/getMyPage";
import { REQUIRED_TRAFFIC_RECORDS } from "@/lib/vercelDomains";
import { CUSTOM_DOMAIN_MAX_LENGTH } from "@/lib/validation";
import { getRegistrableDomain, wwwCompanion } from "@/lib/domainNames";

const initialState: FormState = { error: null };

export function DomainSettings({
  pageId,
  slug,
  rootDomain,
  domains,
  canUseCustomDomain,
}: {
  pageId: string;
  slug: string;
  rootDomain: string;
  domains: MyDomain[];
  canUseCustomDomain: boolean;
}) {
  const [state, action, pending] = useActionState(addCustomDomain, initialState);
  const [, startTransition] = useTransition();

  if (!canUseCustomDomain && domains.length === 0) return null;

  return (
    <section>
      <h2 className="dash__section-title">Custom domain</h2>

      {domains.length > 0 ? (
        <p className="authform__hint" style={{ marginBottom: 12 }}>
          {/* A raw space right after {rootDomain} here would look fine in
              source but get silently trimmed by JSX once the text wraps to
              a second line -- a template literal sidesteps that entirely. */}
          {`${slug}.${rootDomain} stays live too -- connecting a domain adds a second address, it doesn't replace the first.`}
        </p>
      ) : null}

      {domains.length === 0 ? (
        <form className="authform" action={action}>
          <input type="hidden" name="page_id" value={pageId} />
          <label className="authform__label" htmlFor="domain">
            Your domain
          </label>
          <input
            className="authform__input"
            id="domain"
            name="domain"
            placeholder="yourname.com"
            required
            maxLength={CUSTOM_DOMAIN_MAX_LENGTH}
          />
          <p className="authform__hint" style={{ marginTop: 4 }}>
            Already own a domain, or buy one elsewhere and point it here.
          </p>
          {state.error ? <p className="authform__error">{state.error}</p> : null}
          <button className="authform__submit" type="submit" disabled={pending}>
            {pending ? "Adding…" : "Connect domain"}
          </button>
        </form>
      ) : (
        domains.map((d) => (
          <DomainRow key={d.id} domain={d} startTransition={startTransition} />
        ))
      )}
    </section>
  );
}

function DomainRow({
  domain,
  startTransition,
}: {
  domain: MyDomain;
  startTransition: (fn: () => void | Promise<void>) => void;
}) {
  const verified = domain.verification_status === "verified";
  const ownershipRecords = domain.dns_instructions?.verification ?? [];
  const www = wwwCompanion(domain.domain);
  const wwwPending = !!www && !domain.dns_instructions?.www?.verified;
  // A root domain needs two records: its own, plus one for the www address.
  const trafficRecords = www
    ? [REQUIRED_TRAFFIC_RECORDS.apex, REQUIRED_TRAFFIC_RECORDS.subdomain]
    : [
        {
          ...REQUIRED_TRAFFIC_RECORDS.subdomain,
          name: domain.domain.split(".")[0],
        },
      ];

  return (
    <div className="domainrow">
      <div className="domainrow__header">
        <span className="domainrow__name">{domain.domain}</span>
        <span
          className={`domainrow__status ${verified ? "domainrow__status--ok" : ""}`}
        >
          {verified ? "Verified" : domain.unregistered ? "Not registered" : "Pending DNS"}
        </span>
      </div>

      <div className="domainrow__dns">
        {domain.unregistered ? (
          <p className="authform__error" role="alert" style={{ marginBottom: 8 }}>
            {/* Template literal for the same JSX spacing reason as above. */}
            {`We can't find ${getRegistrableDomain(domain.domain)} -- it doesn't appear to be registered. `}
            If it&apos;s misspelled, click Remove and add it again. If you
            haven&apos;t bought it yet, buy it from a domain registrar first.
            A brand-new purchase can take a few hours to show up.
          </p>
        ) : null}
        <p className="authform__hint">
          {verified && wwwPending ? (
            <>
              {`${domain.domain} is connected, but ${www} isn't yet. `}
              At your domain registrar, add the CNAME record below, then click
              Check DNS. Keep the other records in place.
            </>
          ) : verified ? (
            <>
              Verified. These records need to stay in place at your domain
              registrar (wherever you manage DNS for {domain.domain}) for
              this domain to keep working -- if you ever edit DNS there
              again, don&apos;t remove or change them.
            </>
          ) : (
            <>
              Not connected yet. Go to your domain registrar (wherever you
              manage DNS for {domain.domain}) and add{" "}
              {trafficRecords.length > 1 ? "both records" : "the record"} below
              exactly as shown. If a record already exists with the same name,
              replace it rather than adding a second one -- most registrars
              only use one.
            </>
          )}
        </p>
        <table className="domainrow__table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Name</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {trafficRecords.map((r) => (
                <tr key={r.name}>
                  <td>{r.type}</td>
                  <td>{r.name}</td>
                  <td>{r.value}</td>
                </tr>
              ))}
              {ownershipRecords.map((r, i) => (
                <tr key={i}>
                  <td>{r.type}</td>
                  <td className="domainrow__truncate">{r.domain}</td>
                  <td className="domainrow__truncate">{r.value}</td>
                </tr>
              ))}
            </tbody>
        </table>
      </div>

      <div className="domainrow__actions">
        {!verified || wwwPending ? (
          <button
            type="button"
            className="authform__submit"
            style={{ marginTop: 0 }}
            onClick={() =>
              startTransition(async () => {
                await checkDomainVerification(domain.id);
              })
            }
          >
            Check DNS
          </button>
        ) : null}
        <button
          type="button"
          className="authform__switch"
          onClick={() =>
            startTransition(() => removeCustomDomain(domain.id))
          }
        >
          Remove
        </button>
      </div>
    </div>
  );
}
