import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const template = readFileSync("docs/email-templates/password-reset.html", "utf8");

test("the password reset email keeps the values Firebase fills in", () => {
  assert.equal(template.match(/href="%LINK%"/g)?.length, 2);
  assert.ok(template.includes("%EMAIL%"));
});

test("every image in the password reset email is served by this site", () => {
  const sources = [...template.matchAll(/<img[^>]+src="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(sources.length > 0);
  for (const source of sources) {
    const { origin, pathname } = new URL(source);
    assert.equal(origin, "https://yovoice.app");
    assert.ok(pathname.startsWith("/email/"));
    assert.ok(existsSync(`public${pathname}`), `missing public${pathname}`);
  }
});

test("the password reset email has no scripts, stylesheets or leftover addresses", () => {
  assert.doesNotMatch(template, /<script|<style|<link|firebaseapp\.com/i);
});
