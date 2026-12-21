import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, test } from "node:test";

import {
  buildHandoffCookie,
  canRequestHandoff,
  HANDOFF_COOKIE_NAME,
  HANDOFF_FRAGMENT_KEY,
  HANDOFF_SOURCE_MAX_AUTH_AGE_SECONDS,
  HANDOFF_TTL_SECONDS,
  isHandoffToken,
  resolveHandoffCookieScope,
  toBase64Url,
  withHandoffFragment,
} from "../src/lib/auth/session-handoff.ts";

const TOKEN = "A".repeat(43);
const NOW = 1_825_000_000;

describe("hand-off cookie scope", () => {
  test("the site and the app share the yovoice.app parent in production", () => {
    for (const site of ["yovoice.app", "www.yovoice.app", "YoVoice.app"]) {
      assert.deepEqual(resolveHandoffCookieScope(site, "app.yovoice.app"), {
        domain: "yovoice.app",
      });
    }
  });

  test("one local host shares a host-only cookie across ports", () => {
    assert.deepEqual(resolveHandoffCookieScope("localhost", "localhost"), {
      domain: null,
    });
  });

  test("a preview deployment or a look-alike domain gets no hand-off", () => {
    for (const [site, app] of [
      ["yovoice-website.vercel.app", "app.yovoice.app"],
      ["yovoice.app", "yovoice-ec54a.web.app"],
      ["evilyovoice.app", "app.yovoice.app"],
      ["yovoice.app.evil.example", "app.yovoice.app"],
      ["localhost", "app.yovoice.app"],
      ["", "app.yovoice.app"],
    ]) {
      assert.equal(resolveHandoffCookieScope(site, app), null, `${site} -> ${app}`);
    }
  });
});

describe("hand-off cookie", () => {
  test("is short-lived, site-wide, Lax, and Secure over https", () => {
    assert.equal(
      buildHandoffCookie(TOKEN, { domain: "yovoice.app" }, true),
      `${HANDOFF_COOKIE_NAME}=${TOKEN}; Max-Age=${HANDOFF_TTL_SECONDS}; Path=/; ` +
        "SameSite=Lax; Domain=yovoice.app; Secure",
    );
    assert.equal(
      buildHandoffCookie(TOKEN, { domain: null }, false),
      `${HANDOFF_COOKIE_NAME}=${TOKEN}; Max-Age=${HANDOFF_TTL_SECONDS}; Path=/; SameSite=Lax`,
    );
  });

  test("refuses a value that could inject cookie attributes", () => {
    for (const bad of ["short", `${TOKEN}; Domain=evil.example`, `${"A".repeat(42)};`]) {
      assert.throws(() => buildHandoffCookie(bad, { domain: null }, true));
    }
  });
});

describe("hand-off URL", () => {
  test("carries the code in the fragment and keeps the campaign query", () => {
    assert.equal(
      withHandoffFragment("https://app.yovoice.app/?utm_source=site", TOKEN),
      `https://app.yovoice.app/?utm_source=site#${HANDOFF_FRAGMENT_KEY}=${TOKEN}`,
    );
  });

  test("refuses a malformed code", () => {
    assert.throws(() => withHandoffFragment("https://app.yovoice.app/", "a&b=c"));
  });
});

describe("which sessions may ask for a hand-off", () => {
  test("only a fresh, credential-backed session", () => {
    const fresh = { authTimeSeconds: NOW, signInProvider: "google.com" };
    assert.equal(canRequestHandoff(fresh, NOW), true);
    assert.equal(
      canRequestHandoff(
        { ...fresh, authTimeSeconds: String(NOW - HANDOFF_SOURCE_MAX_AUTH_AGE_SECONDS) },
        NOW,
      ),
      true,
    );
    for (const claims of [
      { ...fresh, authTimeSeconds: NOW - HANDOFF_SOURCE_MAX_AUTH_AGE_SECONDS - 1 },
      { ...fresh, authTimeSeconds: NOW + 1 },
      { ...fresh, authTimeSeconds: undefined },
      { ...fresh, authTimeSeconds: "soon" },
      { ...fresh, signInProvider: "custom" },
    ]) {
      assert.equal(canRequestHandoff(claims, NOW), false, JSON.stringify(claims));
    }
  });
});

describe("tokens", () => {
  test("base64url of 32 bytes is a 43-character token", () => {
    const encoded = toBase64Url(new Uint8Array(32).fill(255));
    assert.equal(encoded, "_".repeat(42) + "8");
    assert.equal(isHandoffToken(encoded), true);
    assert.equal(isHandoffToken(`${encoded}=`), false);
    assert.equal(isHandoffToken(7), false);
  });
});

describe("the launch route", () => {
  test("opens the app through the hand-off and falls back to a plain launch", async () => {
    const page = await readFile("src/app/app/page.tsx", "utf8");
    assert.match(page, /resolveAppLaunchUrl\(/);
    // Whatever the hand-off does, the visitor still reaches the app.
    assert.match(page, /window\.location\.replace\(/);
    const client = await readFile("src/lib/auth/session-handoff-client.ts", "utf8");
    assert.match(client, /createSessionHandoffV1/);
    // The verifier goes into the cookie, never into the URL.
    assert.doesNotMatch(client, /withHandoffFragment\([^)]*verifier/);
  });
});
