import type { Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

export const BASE_URL = "http://lvh.me:3100";

export function serviceRoleClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

// Test data is namespaced under this prefix purely so it's recognizable
// when eyeballing the Supabase dashboard -- cleanup is by user id (via
// cleanupUser below, cascade-deletes everything), not by this prefix.
export function testEmail(label: string) {
  return `e2e-${label}-${Date.now()}@example.com`;
}

export function testSlug(label: string) {
  return `e2e${label}${Date.now().toString().slice(-8)}`;
}

export async function signUp(page: Page, email: string, password: string) {
  await page.goto(`${BASE_URL}/login?mode=signup`, { waitUntil: "load" });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]:has-text("Create account")');
  await page.waitForURL("**/dashboard", { timeout: 30_000 });
}

export async function signOut(page: Page) {
  await page.click('.dashnav__bar button:has-text("Sign out")');
  await page.waitForURL("**/login", { timeout: 15_000 });
}

export async function createPage(page: Page, slug: string, displayName: string) {
  await page.waitForSelector("#slug", { timeout: 20_000 });
  await page.fill("#slug", slug);
  await page.fill("#display_name", displayName);
  await page.click('button:has-text("Create my page")');
  await page.waitForSelector(".dash__title", { timeout: 20_000 });
}

// Waits for the real server round trip to settle (the submit button
// re-enabling), not just the optimistic UI update -- otherwise a
// follow-up navigation can abort the in-flight request before the DB
// write actually happens.
export async function addLink(page: Page, label: string, url: string) {
  await page.fill('input[name="label"]', label);
  await page.fill('input[name="url"]', url);
  await page.click('button[type="submit"]:has-text("Add link")');
  await page.waitForSelector('button[type="submit"]:has-text("Add link"):not([disabled])', {
    timeout: 45_000,
  });
  await page.waitForFunction(
    () => {
      const el = document.querySelector(".linkseditor__clicks");
      return !el || !el.textContent?.includes("Adding");
    },
    { timeout: 30_000 }
  );
}

// admin.auth.admin.listUsers() only returns its first page (default page
// size) with no email filter -- this dev project has accumulated hundreds
// of test users over the course of building this app, so a freshly
// signed-up user is very likely not on page 1. profiles.email (populated
// by the handle_new_user trigger, see migration 0002) is a direct,
// unpaginated lookup instead.
export async function getUserIdByEmail(email: string): Promise<string> {
  const admin = serviceRoleClient();
  const { data, error } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (error || !data) throw new Error(`No profile found for ${email}: ${error?.message}`);
  return data.id;
}

export async function getPageIdByOwner(ownerId: string): Promise<string> {
  const admin = serviceRoleClient();
  const { data } = await admin.from("pages").select("id").eq("owner_id", ownerId).maybeSingle();
  if (!data) throw new Error(`No page found for owner ${ownerId}`);
  return data.id;
}

// Stands in for a real Stripe checkout completing -- the webhook path
// itself is Stripe's problem to have delivered correctly, not something
// worth re-verifying end-to-end on every test run.
export async function seedActiveSubscription(ownerId: string) {
  const admin = serviceRoleClient();
  await admin.from("subscriptions").insert({
    owner_id: ownerId,
    stripe_customer_id: `cus_e2e_${Date.now()}`,
    stripe_subscription_id: `sub_e2e_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    plan: "standard",
    status: "active",
  });
}

// Stands in for a real photo upload (moderation + sharp/vibrant analysis
// are exercised by their own dedicated coverage, not needed again here).
export async function seedFakePhoto(pageId: string) {
  const admin = serviceRoleClient();
  const { data: asset, error } = await admin
    .from("assets")
    .insert({
      page_id: pageId,
      blob_url: "https://example.com/fake.jpg",
      width: 600,
      height: 900,
      avg_luminance_lower: 0.5,
      dominant_color: "#c9622b",
      moderation_status: "approved",
    })
    .select("id")
    .single();
  if (error || !asset) throw new Error(`Could not seed a fake photo: ${error?.message}`);
  await admin.from("pages").update({ photo_asset_id: asset.id }).eq("id", pageId);
}

// Every table this could touch cascades from auth.users -> profiles
// (on delete cascade), and pages/subscriptions/etc. all cascade from
// there too -- deleting the auth user is enough to remove everything a
// test seeded.
export async function cleanupUser(email: string) {
  const admin = serviceRoleClient();
  // Same pagination issue as getUserIdByEmail -- look up via profiles,
  // not the unfiltered/paginated listUsers().
  const { data } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (!data) return;
  await admin.auth.admin.deleteUser(data.id);
}
