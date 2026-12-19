import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the gradient hero line reserves paint space for letter descenders", async () => {
  const [hero, lit, css] = await Promise.all([
    readFile("src/components/spatial/spatial-home.tsx", "utf8"),
    readFile("src/components/spatial/spatial.module.css", "utf8"),
    readFile("src/app/globals.css", "utf8"),
  ]);

  // The homepage headline's gradient line carries its own room for descenders.
  assert.match(hero, /<h1 id="hero-heading"[^>]*>[\s\S]*?<span className=\{s\.lit\}>your voice\.<\/span>/);
  assert.match(lit, /\.lit\s*\{[^}]*padding-bottom:\s*\.12em;/);
  assert.match(
    css,
    /\.text-gradient-descender-safe\s*\{[^}]*overflow:\s*visible;[^}]*margin-bottom:\s*-\.12em;[^}]*padding-bottom:\s*\.12em;/s,
  );
});

test("hero rotator uses compact 44px controls instead of tiny pagination dots", async () => {
  const rotator = await readFile(
    "src/components/hero/hero-prompt-rotator.tsx",
    "utf8",
  );

  assert.match(rotator, /Show previous welcome message/);
  assert.match(rotator, /Show next welcome message/);
  assert.match(rotator, /min-h-11/);
  assert.match(rotator, /size-11/);
  assert.doesNotMatch(rotator, /heroPrompts\.map\(\(prompt, index\)/);
});
