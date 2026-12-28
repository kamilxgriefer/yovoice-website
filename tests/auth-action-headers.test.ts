import assert from "node:assert/strict";
import { test } from "node:test";

import nextConfig from "../next.config.ts";

const TOKEN_PATHS = [
  "/auth/action",
  "/reset-password",
  "/verify-email",
  "/recover-email",
  "/revert-second-factor",
];

test("the release build enforces the shared policy, including Firebase sign-in", async () => {
  assert.equal(typeof nextConfig.headers, "function");
  const entries = await nextConfig.headers!();
  const global = entries.find(({ source }) => source === "/:path*");

  assert.ok(global, "missing global security headers");
  const headers = new Map(
    global.headers.map(({ key, value }) => [key.toLowerCase(), value]),
  );

  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.equal(
    headers.get("referrer-policy"),
    "strict-origin-when-cross-origin",
  );
  assert.equal(
    headers.get("strict-transport-security"),
    "max-age=63072000",
  );
  assert.match(headers.get("permissions-policy") ?? "", /camera=\(\)/);
  assert.match(headers.get("permissions-policy") ?? "", /microphone=\(\)/);
  const csp = headers.get("content-security-policy");
  assert.ok(csp, "production needs a blocking CSP");
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'self'/);
  assert.match(csp, /script-src-attr 'none'/);
  assert.doesNotMatch(csp, /unsafe-eval|report-uri|report-to/i);
  // Google / Apple popups finish on the Firebase handler domain, never on
  // auth.yovoice.app (src/lib/firebase/auth-domain.ts); the SDK frames its
  // /__/auth/iframe, so frame-src must allow it.
  const directives = new Map(
    csp
      .split(";")
      .map((directive) => directive.trim().split(/\s+/))
      .map(([name, ...sources]) => [name, sources] as const),
  );
  assert.ok(
    directives.get("frame-src")?.includes("https://yovoice-ec54a.firebaseapp.com"),
    "frame-src allows the Firebase auth handler iframe",
  );
  assert.ok(directives.get("script-src")?.includes("https://apis.google.com"));
  assert.doesNotMatch(csp, /auth\.yovoice\.app/);
  assert.ok(directives.get("connect-src")?.includes("https://*.googleapis.com"));
  assert.ok(directives.get("frame-src")?.includes("https://checkout.stripe.com"));
  assert.ok(!directives.get("script-src")?.includes("*"));
});

test("reCAPTCHA sources only appear in explicitly configured browser builds", async () => {
  const saved = process.env;
  try {
    for (const [siteKey, emulator, enabled] of [
      ["", "", false],
      ["   ", "", false],
      ["test-only", "127.0.0.1:9099", false],
      ["test-only", "", true],
    ] as const) {
      process.env = {
        ...saved,
        NEXT_PUBLIC_RECAPTCHA_V3_SITE_KEY: siteKey,
        NEXT_PUBLIC_AUTH_EMULATOR_HOST: emulator,
      };
      const url = new URL("../next.config.ts", import.meta.url);
      url.searchParams.set("case", JSON.stringify([siteKey, emulator]));
      const { default: config } = await import(url.href);
      const [global] = await config.headers();
      const policy = global.headers.find(
        ({ key }: { key: string }) => key === "Content-Security-Policy",
      ).value;
      assert.equal(policy.includes("https://www.google.com/recaptcha/"), enabled);
      assert.equal(policy.includes("https://recaptcha.google.com/recaptcha/"), enabled);
      assert.doesNotMatch(policy, /test-only/);
    }
  } finally {
    process.env = saved;
  }
});

test("every email action-code page suppresses caching, referrers and indexing", async () => {
  assert.equal(typeof nextConfig.headers, "function");
  const entries = await nextConfig.headers!();

  for (const path of TOKEN_PATHS) {
    const entry = entries.find(({ source }) => source === path);
    assert.ok(entry, `missing security headers for ${path}`);

    const headers = new Map(
      entry.headers.map(({ key, value }) => [key.toLowerCase(), value]),
    );
    assert.equal(headers.get("cache-control"), "private, no-store, max-age=0");
    assert.equal(headers.get("referrer-policy"), "no-referrer");
    assert.equal(headers.get("x-robots-tag"), "noindex");
  }
});
