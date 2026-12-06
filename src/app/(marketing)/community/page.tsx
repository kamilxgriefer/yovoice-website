import { redirect } from "next/navigation";

/**
 * This page left the website's story with version 1.0 (app ADR-268; owner
 * decision 2026-12-06: redirect it). The old content is in git history.
 * A temporary redirect (307), so search engines and browsers do not keep it
 * if the page comes back.
 */
export default function RetiredPage() {
  redirect("/");
}
