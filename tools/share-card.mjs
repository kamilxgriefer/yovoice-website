// Draws the picture people see when they share a link to the site:
//
//   node tools/share-card.mjs
//
// The phone on it is one frame of the homepage's own engine
// (src/components/home/scene/engine.ts) showing the real Start screen from
// public/screenshots/build-51/, and the logo is public/logos/. Run it again
// whenever one of them changes. No server is needed.
//
// Writes public/share-card.jpg, 1200 x 630, served by
// src/app/opengraph-image.tsx. Needs Playwright with Chromium (it is not a
// dependency of the site): set PLAYWRIGHT_FROM to a node_modules folder that
// has it.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const local = createRequire(path.join(repo, "package.json"));
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_FROM ?? "/opt/node22/lib/node_modules", "/"))("playwright");
const typescript = local("typescript");
const sharp = local("sharp");

const WIDTH = 1200;
const HEIGHT = 630;

/** Eleven strands, as everywhere in the brand; they stay behind the phone and off the words. */
const strands = Array.from({ length: 11 }, (_, i) => i - 5)
  .map((o) => `<path d="M 860,${640 + 20 * o} C 940,${560 + 16 * o} 1010,${330 + 22 * o} 1240,${250 + 32 * o}" stroke-width="${o % 3 ? 2.5 : 7}" opacity="${(0.62 - Math.abs(o) * 0.07).toFixed(2)}"/>`)
  .join("");

const CARD = `<!doctype html><meta charset="utf-8">
<style>
@font-face{font-family:Card;src:url(/font.woff2);font-weight:200 800;font-stretch:75% 100%}
*{margin:0;box-sizing:border-box}
body{position:relative;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;color:#211629;font-family:Card;
background:radial-gradient(900px 620px at 88% 96%,#ffb25e,transparent 70%),linear-gradient(112deg,#ff3d9a 8%,#ff6f73 46%,#ff9a3d 88%)}
svg,canvas{position:absolute;inset:0;width:${WIDTH}px;height:${HEIGHT}px}
svg{fill:none;stroke:#fff;stroke-linecap:round}
.brand{position:absolute;left:62px;top:36px;display:flex;align-items:center;gap:14px;font-size:40px;font-weight:800;letter-spacing:-.02em}
.brand img{height:78px}
h1{position:absolute;left:64px;top:152px;font-size:186px;line-height:.86;font-weight:800;font-stretch:75%;letter-spacing:-.012em}
p{position:absolute;left:68px;bottom:50px;font-size:31px;font-weight:650}
</style>
<svg viewBox="0 0 ${WIDTH} ${HEIGHT}">${strands}</svg>
<div class="brand"><img src="/logos/yo-voice-symbol.png" alt="">YO Voice</div>
<h1>Say it with<br>your voice.</h1>
<p>A voice messenger for small groups.</p>
<canvas></canvas>
<script type="importmap">{"imports":{"ogl":"/ogl/index.js"}}</script>`;

const compile = (file) =>
  typescript
    .transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: "ESNext", target: "ES2022" } })
    .outputText.replace(/from "(\.[^"]*)"/g, 'from "$1.js"');

const browser = await chromium.launch({
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
});
const page = await (await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 2 })).newPage();
page.on("pageerror", (error) => console.error(error.message));
await page.route("http://card.test/**", (route) => {
  const url = new URL(route.request().url()).pathname;
  const script = (body) => route.fulfill({ contentType: "text/javascript", body });
  if (url === "/") return route.fulfill({ contentType: "text/html", body: CARD });
  if (url === "/font.woff2") return route.fulfill({ body: fs.readFileSync(path.join(repo, "src/app/fonts/bricolage-grotesque-latin.woff2")) });
  if (url.startsWith("/ogl/")) return script(fs.readFileSync(path.join(repo, "node_modules/ogl/src", url.slice(5))));
  if (url.startsWith("/scene/")) return script(compile(path.join(repo, "src/components/home", url.replace(/\.js$/, ".ts"))));
  const file = path.join(repo, "public", url);
  return fs.existsSync(file) ? route.fulfill({ body: fs.readFileSync(file) }) : route.fulfill({ status: 404, body: "" });
});
await page.goto("http://card.test/");
await page.evaluate(
  async ({ width, height }) => {
    await document.fonts.ready;
    const { SceneEngine } = await import("/scene/engine.js");
    const engine = await SceneEngine.create(document.querySelector("canvas"), { dpr: 2, captureWidth: 1170, first: "start" });
    engine.resize(width, height, 2600);
    engine.draw({
      time: 0,
      phone: { x: 918, y: 386, h: 702, rx: 3, ry: -15, rz: 3.4 },
      phoneOn: true,
      screen: "start",
      next: "start",
      circle: null,
      ground: [1, 0.55, 0.3],
      // On a bright field, without the light the phone carries at night.
      flood: 1,
      heat: 0,
      shadow: 0.9,
      holes: [],
      holesInNext: false,
      press: 0,
      button: [0.5, 0.5],
      run: 0.3,
      light: 0,
      ribbon: null,
    });
  },
  { width: WIDTH, height: HEIGHT },
);
const png = await page.screenshot();
await browser.close();
const file = path.join(repo, "public/share-card.jpg");
const { size } = await sharp(png).resize(WIDTH, HEIGHT).jpeg({ quality: 90, progressive: true, mozjpeg: true }).toFile(file);
if (process.argv[2]) fs.writeFileSync(process.argv[2], png);
console.log(`${path.relative(repo, file)}  ${WIDTH} x ${HEIGHT}  ${Math.round(size / 1024)} KB`);
