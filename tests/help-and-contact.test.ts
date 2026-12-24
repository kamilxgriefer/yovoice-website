import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = join(import.meta.dirname, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const page = (name: string) => read(`src/app/(marketing)/${name}/page.tsx`);

const PAGE_GROUPS = ["(marketing)", "(auth)", "(account)"];
const routeExists = (route: string) =>
  PAGE_GROUPS.some((group) => existsSync(join(root, "src/app", group, route, "page.tsx")));

/** Every id a /faq#… link can open. */
const faqIds = new Set([...page("faq").matchAll(/\bid: "([\w-]+)"/g)].map((match) => match[1]));

test("every answer the Help Center offers exists", () => {
  const links = [...page("help-center").matchAll(/href: "([^"]+)"/g)].map((match) => match[1]);
  assert.ok(links.length >= 15, `expected the topic list, found ${links.length} links`);
  for (const link of links) {
    const [route, hash] = link.split("#");
    assert.ok(routeExists(route), `${link} leads to no page`);
    if (route === "/faq" && hash) assert.ok(faqIds.has(hash), `${link} opens no question`);
    if (route === "/safety" && hash) assert.match(page("safety"), new RegExp(`id="${hash}"`));
  }
});

test("a link to one answer goes there, also when the browser opened it but stayed at the top", () => {
  const opener = read("src/components/marketing/open-linked-answer.tsx");
  assert.doesNotMatch(opener, /details\.open\) return;/);
  // Not on a reload or Back: those keep the visitor's place.
  assert.match(opener, /type === "navigate"\) requestAnimationFrame\([^;]*scrollY === 0 && target\.scrollIntoView\(/);
});

test("the contents list of a long document ends above the sound deck", () => {
  const css = read("src/components/marketing/legal-document.module.css");
  const room = Number(/max-height: calc\(100svh - var\(--header-height\) - ([\d.]+)rem\);/.exec(css)?.[1]);
  assert.match(css, /top: calc\(var\(--header-height\) \+ 2rem\);/);
  // The deck is 5.25rem high and stands 1.25rem from the bottom.
  assert.ok(room >= 2 + 5.25 + 1.25, `${room}rem`);
});

test("the Help Center no longer leads to the old features wording", () => {
  assert.doesNotMatch(page("help-center"), /["/]features/);
});

test("questions keep one address each, so links to them stay unambiguous", () => {
  const all = [...page("faq").matchAll(/\bid: "([\w-]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(all).size, all.length);
});

test("links from Safety into the Privacy Policy point at sections that exist", () => {
  const anchors = [...page("safety").matchAll(/href="\/privacy#([\w-]+)"/g)].map((match) => match[1]);
  assert.ok(anchors.length > 0);
  for (const anchor of anchors) assert.match(page("privacy"), new RegExp(`id: "${anchor}"`));
});

test("every address people can write to stays on its page", () => {
  for (const email of ["support", "safety", "press", "privacy"]) {
    assert.match(page("contact"), new RegExp(`${email}@yovoice\\.app`));
  }
  assert.match(page("safety"), /<AddressLine email="safety@yovoice\.app" subject="Safety report"/);
  assert.match(page("safety"), /Urgent safety issues get priority\./);
  assert.match(page("careers"), /careers@yovoice\.app/);
  assert.match(page("help-center"), /support@yovoice\.app/);
});

test("Safety says what is not protected as plainly as what is", () => {
  const safety = page("safety");
  assert.match(safety, /not end to end/);
  assert.doesNotMatch(safety, /(?<!not )end[- ]to[- ]end encrypt|fully encrypted|completely private/i);
  assert.equal(safety.match(/^ {2}"No [^"]+\.",$/gm)?.length, 6, "all six community rules");
});

test("Safety carries the child safety standards that Google Play links to", () => {
  const safety = page("safety").replace(/\s+/g, " ");
  const section = safety.slice(safety.indexOf("const childSafety"));
  assert.match(section, /id="child-safety"/, "the anchor given to Google Play");
  assert.match(section, /YO Voice strictly prohibits child sexual abuse and exploitation \(CSAE\)/);
  for (const term of ["CSAM", "grooming", "sextortion", "112", "mailto:safety@yovoice.app"]) {
    assert.ok(section.includes(term), term);
  }
  assert.match(section, /to the competent authorities as required by law/);
  assert.doesNotMatch(section, /within \d+|\d+ hours|automatically (detect|scan)|we scan/i, "no promise we can't keep");
});

test("the message gate offers the app's four choices, in the app's words", () => {
  const gate = read("src/app/(marketing)/safety/message-gate.tsx");
  for (const label of ["Everyone", "People you follow", "Friends only", "Nobody"]) {
    assert.ok(gate.includes(`label: "${label}"`), label);
  }
  assert.match(gate, /Sample people\./);
  // Native radio buttons under a legend; the picture beside them is decoration.
  assert.match(gate, /<fieldset[\s\S]*?<legend[\s\S]*?type="radio"/);
});

test("nothing in the account area is white on a bright colour, or in capitals", () => {
  const dir = join(root, "src/app/(account)");
  const files = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((file) => /\.(tsx|css)$/.test(file));
  assert.ok(files.length >= 8);
  for (const file of files) {
    assert.doesNotMatch(readFileSync(join(dir, file), "utf8"), /\b(?:text|bg)-white\b|\buppercase\b|#fff\b/i, file);
  }
  const styles = readFileSync(join(dir, "account/account.module.css"), "utf8");
  assert.match(styles, /\[aria-checked="true"\] > span::after \{ border-color: var\(--ink\)/);
});

test("the 404 page offers two ways out", () => {
  const notFound = read("src/app/not-found.tsx");
  assert.match(notFound, /<Link href="\/"/);
  assert.match(notFound, /<Link href="\/help-center"/);
});
