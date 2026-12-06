import { redirect } from "next/navigation";

import { PremiumPlansView } from "@/components/premium/premium-plans-view";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Premium",
  description: "Manage an existing YO Voice Premium subscription.",
  path: "/premium",
});

/**
 * Premium left the app's navigation and the website's story in version 1.0
 * (app ADR-268; owner decision 2026-12-06: redirect the page). Its code and
 * billing stay, so this route keeps one job: Stripe still returns here.
 *
 * - `?checkout=…` is Stripe Checkout coming back (functions/premium/
 *   stripe_billing.js, CHECKOUT_SUCCESS_URL / CHECKOUT_CANCEL_URL): the plans
 *   view shows the result as before.
 * - Anything else, including the Billing Portal's return URL
 *   (BILLING_RETURN_URL, plain /premium), goes to /premium/manage, where a
 *   paying account sees its subscription.
 *
 * A temporary redirect (307), so search engines and browsers do not keep it
 * if Premium comes back.
 */
export default async function PremiumPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { checkout } = await searchParams;
  if (checkout === undefined) redirect("/premium/manage");
  return <PremiumPlansView />;
}
