"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { addCustomDomain } from "@/app/dashboard/domainActions";

// After a successful Stripe checkout that carried an optional custom domain
// (see billingActions.createCheckoutUrl), the domain comes back as a query
// param on the success redirect. Attach it automatically here instead of
// making the creator go find the domain settings section themselves.
export function AutoAttachDomain({ pageId }: { pageId: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const attempted = useRef(false);

  useEffect(() => {
    const billing = searchParams.get("billing");
    const domain = searchParams.get("domain");
    if (billing !== "success" || !domain || attempted.current) return;
    attempted.current = true;

    const formData = new FormData();
    formData.set("page_id", pageId);
    formData.set("domain", domain);
    addCustomDomain({ error: null }, formData).finally(() => {
      router.replace("/dashboard");
    });
  }, [searchParams, pageId, router]);

  return null;
}
