import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

/** The declarations of the first `:root` block, the site's one palette. */
function rootTokens(css: string): Map<string, string> {
  const start = css.indexOf(":root {");
  const block = css.slice(start, css.indexOf("\n}", start)).replace(/\/\*[\s\S]*?\*\//g, "");
  return new Map([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim().toLowerCase()]));
}

function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((at) => {
      const c = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

test("website semantic colours stay aligned with the Flutter Dark palette (Kinetyka)", async () => {
  const tokens = rootTokens(await readFile("src/app/globals.css", "utf8"));

  for (const [name, value] of Object.entries({
    "--background": "#0b0420",
    "--background-top": "#170a33",
    "--foreground": "#f7f3ff",
    "--surface": "#160c2e",
    "--surface-muted": "#100726",
    "--surface-raised": "#21143f",
    "--surface-sunken": "#08031a",
    "--primary": "#ff3d9a",
    "--secondary": "#ff9a3d",
    "--audio": "#3de0ff",
    "--ink": "#211629",
    "--accent": "#ff7ab8",
    "--border": "#33275a",
    "--border-strong": "#7a6ba8",
    "--text-secondary": "#bcb3d6",
    "--text-tertiary": "#9a90b8",
    "--navigation-surface": "#150b2c",
    "--navigation-outline": "#6e5c9c",
    "--navigation-inactive": "#968cb6",
    "--focus": "#3de0ff",
    "--live": "#ff335c",
    "--success-surface": "#10271c",
    "--success": "#57d99a",
    "--warning-surface": "#2e2410",
    "--warning": "#ffc94d",
    "--info-surface": "#102337",
    "--info": "#6fc3ff",
    "--danger-surface": "#32131d",
    "--error": "#ffb3be",
  })) {
    assert.equal(tokens.get(name), value, name);
  }
});

test("text on the voice colours is ink, and every text token passes on every surface", async () => {
  const css = await readFile("src/app/globals.css", "utf8");
  const tokens = rootTokens(css);
  const hex = (name: string) => tokens.get(name) ?? assert.fail(name);

  for (const fill of ["--primary", "--secondary", "--audio"]) {
    assert.ok(contrast(hex("--ink"), hex(fill)) >= 4.5, `ink on ${fill}`);
  }
  for (const text of ["--foreground", "--text-secondary", "--text-tertiary", "--accent"]) {
    for (const surface of ["--background", "--background-top", "--surface", "--surface-muted", "--surface-raised", "--surface-sunken"]) {
      assert.ok(contrast(hex(text), hex(surface)) >= 4.5, `${text} on ${surface}`);
    }
  }
  // The edge of a control has to be seen (WCAG 1.4.11).
  assert.ok(contrast(hex("--border-strong"), hex("--background")) >= 3);

  for (const selector of ["premium-button", "chip-active", "release-build-orb"]) {
    const rule = new RegExp(`\\.${selector} \\{([^}]*)\\}`).exec(css)?.[1] ?? assert.fail(selector);
    assert.match(rule, /background: var\(--(?:primary|action)\)(?: border-box)?;/);
    assert.match(rule, /color: var\(--ink\);/);
  }
  // The same for text set on it with utility classes, as on Premium's badge.
  const files = (await readdir("src", { recursive: true })).filter((file) => file.endsWith(".tsx"));
  assert.ok(files.length > 50);
  for (const file of files) {
    for (const [classes] of (await readFile(`src/${file}`, "utf8")).matchAll(/"[^"\n]*\bbg-\[var\(--(?:primary|secondary|audio)\)\](?!\/)[^"\n]*"/g)) {
      assert.doesNotMatch(classes, /\btext-white\b/, `${file}: ${classes}`);
    }
  }
});

test("one family and one headline scale for the whole site", async () => {
  const [css, layout] = await Promise.all([
    readFile("src/app/globals.css", "utf8"),
    readFile("src/app/layout.tsx", "utf8"),
  ]);
  assert.match(layout, /bricolage-grotesque-latin\.woff2/);
  assert.doesNotMatch(layout, /next\/font\/google/);
  assert.doesNotMatch(css, /--font-inter/);
  for (const name of ["hero", "page", "section", "card"]) {
    assert.match(css, new RegExp(`--type-${name}: clamp\\(`));
    assert.match(css, new RegExp(`font-size: var\\(--type-${name}\\)`));
  }
  assert.match(css, /font-stretch: 75%;\s*font-weight: 800;/);
});

test("release states and global keyboard focus use semantic tokens", async () => {
  const [css, updates] = await Promise.all([
    readFile("src/app/globals.css", "utf8"),
    readFile("src/app/(marketing)/updates/page.tsx", "utf8"),
  ]);

  assert.match(css, /:focus-visible\s*\{[^}]*var\(--focus\)/s);
  for (const status of ["live", "testing", "ready", "verification", "superseded"]) {
    assert.match(css, new RegExp(`release-status\\[data-status="${status}"\\]`));
  }
  assert.match(updates, /data-status=\{status\}/);
  assert.match(updates, /data-status=\{update\.status\}/);
  assert.doesNotMatch(updates, /leading-4 opacity-70/);
});

test("premium release surfaces reuse shared tokens and preserve semantic headings", async () => {
  const [css, spotlight, updates] = await Promise.all([
    readFile("src/app/globals.css", "utf8"),
    readFile("src/components/sections/latest-release-spotlight.tsx", "utf8"),
    readFile("src/app/(marketing)/updates/page.tsx", "utf8"),
  ]);

  for (const pattern of [
    /\.release-spotlight\s*\{/,
    /\.release-build-orb\s*\{/,
    /\.release-scope-card\s*\{/,
    /\.release-card-featured\s*\{/,
  ]) {
    assert.match(css, pattern);
  }

  assert.match(spotlight, /aria-labelledby="latest-release-heading"/);
  assert.match(spotlight, /id="latest-release-heading"/);
  assert.match(spotlight, /min-h-12/);
  assert.match(updates, /aria-labelledby=\{update\.slug \+ "-title"\}/);
  for (const source of [spotlight, updates]) {
    assert.match(source, /<span className="sr-only">Build <\/span>/);
    assert.doesNotMatch(source, /aria-label=\{"Build " \+ update\.release\.buildNumber\}/);
  }
});

test("keyboard skip link retains explicit contrast above the anchor reset", async () => {
  const [css, layout] = await Promise.all([
    readFile("src/app/globals.css", "utf8"),
    readFile("src/app/layout.tsx", "utf8"),
  ]);

  assert.match(layout, /href="#main-content"/);
  assert.match(layout, /className="skip-link focus-ring /);
  assert.match(layout, /focus:translate-y-0/);
  assert.match(css, /\.skip-link\s*\{[^}]*background:\s*#fff;/s);
  assert.match(css, /\.skip-link\s*\{[^}]*color:\s*#211629;/s);
});

test("the header's actions float above the strip of light, and the action gradient starts at the button's edge", async () => {
  const [css, header, lightBar] = await Promise.all(
    ["src/app/globals.css", "src/components/layout/site-header.tsx", "src/components/brand/light-bar.module.css"].map((path) => readFile(path, "utf8")),
  );
  const strip = Number(lightBar.match(/\.bar \{[^}]*height: (\d+)px/)?.[1]);
  const bar = Number(css.match(/--header-height: max\((\d+)px/)?.[1]);
  const action = Number(css.match(/\.header-action \{[^}]*min-height: ([\d.]+)rem/)?.[1]) * 16;
  assert.ok((bar - strip - action) / 2 >= 8, "8px of air above and below the button");
  assert.match(header, new RegExp(`h-\\[var\\(--header-height\\)\\][^"]*pb-\\[${strip}px\\]`), "the row is centred above the strip");
  // Every pill in the row has the small size, also when somebody is signed in.
  const row = header.slice(header.indexOf("<nav className={`${DESKTOP_ROW}"), header.indexOf("ref={mobileToggleRef}"));
  assert.equal(row.match(/premium-button/g)?.length, 5);
  assert.equal(row.match(/premium-button(-ghost)? \$\{ACTION\}/g)?.length, 5);
  // Measured from inside the transparent border, the gradient repeats under it as a sliver of the other colour.
  assert.match(css, /\.premium-button \{[^}]*background: var\(--action\) border-box;/);
});
