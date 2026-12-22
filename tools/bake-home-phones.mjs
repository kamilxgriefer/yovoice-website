// Bakes the still pictures of the homepage's phone:
//
//   node tools/bake-home-phones.mjs            all of them
//   node tools/bake-home-phones.mjs start|get  only names that match
//
// Each picture is one frame of the homepage's own engine (src/components/home/
// scene/engine.ts) at a stand from src/components/home/places.ts, so the
// moving page can take over from the still one without anyone noticing. Bake
// again whenever a capture in public/screenshots/build-51/, the logo, a stand,
// a place a part leaves (LEFT_BEHIND) or a shader changes. No server is needed.
//
// Writes public/screenshots/build-51/home-<name>[-narrow].webp. Needs
// Playwright with Chromium (it is not a dependency of the site): set
// PLAYWRIGHT_FROM to a node_modules folder that has it.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const home = path.join(repo, "src/components/home");
const captures = path.join(repo, "public/screenshots/build-51");
const local = createRequire(path.join(repo, "package.json"));
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_FROM ?? "/opt/node22/lib/node_modules", "/"))("playwright");
const typescript = local("typescript");
const sharp = local("sharp");

const compile = (file) =>
  typescript
    .transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: "ESNext", target: "ES2022" } })
    .outputText.replace(/from "@\/\.\.\/public(\/[^"]*)"/g, 'from "$1.js"')
    .replace(/from "(\.[^"]*)"/g, 'from "$1.js"');

const load = (file) => import(`data:text/javascript,${encodeURIComponent(compile(path.join(home, file)))}`);
const { STANDS, LEFT_BEHIND, THREAD_GAP } = await load("places.ts");
const { SERVER_FIELDS } = await load("copy.ts");

const TYPES = Object.keys(SERVER_FIELDS);
/** The light of the field a phone stands on, linear (the scene uses the same numbers). */
const lightOf = (stand) =>
  stand === "record" ? [1, 0.16, 0.17] : TYPES.includes(stand) ? [1, 3, 5].map((at) => (Number.parseInt(SERVER_FIELDS[stand].slice(at, at + 2), 16) / 255) ** 2.2) : [0.05, 0.72, 1];
/** [name of the picture, where the phone stands, the screen it shows] */
const PICTURES = Object.keys(STANDS).map((stand) => [TYPES.includes(stand) ? `server-${stand}` : stand, stand, { chats: "thread", get: "start" }[stand] ?? stand]);
/** The two drawings, and the distance of the camera in each (home.module.css, `--eye`). */
const DRAWINGS = { wide: { width: 1440, height: 900, eye: 2600 }, narrow: { width: 390, height: 844, eye: 1700 } };
/** The picture's size, in heights of the phone: room for the light round it to fade out (home.tsx and home.module.css use the same numbers). */
const [ACROSS, DOWN] = [1.02, 1.52];
const NIGHT = new Set(["start", "chats", "get"]);

const PAGE = `<!doctype html>
<style>html,body{margin:0;background:transparent}canvas{display:block;width:100vw;height:100vh}</style>
<canvas></canvas>
<script type="importmap">{"imports":{"ogl":"/ogl/index.js"}}</script>`;

/** Serves the scene's modules, ogl and the public folder to the page, from disk. */
async function serve(page) {
  await page.route("http://scene.test/**", (route) => {
    const url = new URL(route.request().url()).pathname;
    const script = (body) => route.fulfill({ contentType: "text/javascript", body });
    if (url === "/") return route.fulfill({ contentType: "text/html", body: PAGE });
    if (url.startsWith("/ogl/")) return script(fs.readFileSync(path.join(repo, "node_modules/ogl/src", url.slice(5))));
    // A picture that is imported is its address (textures.ts).
    if (url.endsWith(".webp.js")) return script(`export default { src: ${JSON.stringify(url.slice(0, -3))} };`);
    if (url.startsWith("/scene/")) return script(compile(path.join(home, url.replace(/\.js$/, ".ts"))));
    const file = path.join(repo, "public", url);
    return fs.existsSync(file) ? route.fulfill({ body: fs.readFileSync(file) }) : route.fulfill({ status: 404, body: "" });
  });
}

const only = new RegExp(process.argv[2] ?? ".");
const browser = await chromium.launch({
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
});
let total = 0;
for (const [form, drawing] of Object.entries(DRAWINGS)) {
  for (const [name, stand, screen] of PICTURES) {
    if (!only.test(name)) continue;
    const pose = STANDS[stand][form];
    const size = { width: Math.round(pose.h * ACROSS), height: Math.round(pose.h * DOWN) };
    // The page is large enough for the whole picture, and the camera looks at the drawing's middle.
    const half = {
      x: Math.max(drawing.width / 2, Math.abs(pose.x) + size.width / 2),
      y: Math.max(drawing.height / 2, Math.abs(pose.y - drawing.height / 2) + size.height / 2),
    };
    const viewport = { width: Math.ceil(half.x) * 2, height: Math.ceil(half.y) * 2 };
    const close = stand === "chats";
    const dpr = form === "narrow" ? (close ? 2 : 2.5) : close ? 1.25 : 2;
    const context = await browser.newContext({ viewport, deviceScaleFactor: dpr });
    const page = await context.newPage();
    page.on("pageerror", (error) => console.error(`${name}: ${error.message}`));
    await serve(page);
    await page.goto("http://scene.test/");
    const middle = { x: viewport.width / 2 + pose.x, y: viewport.height / 2 + pose.y - drawing.height / 2 };
    await page.evaluate(
      async ({ pose, middle, viewport, dpr, screen, eye, night, holes, gap, field, close }) => {
        const { SceneEngine } = await import("/scene/engine.js");
        const engine = await SceneEngine.create(document.querySelector("canvas"), { dpr, captureWidth: 1170, first: screen });
        engine.resize(viewport.width, viewport.height, eye);
        engine.draw({
          time: 0,
          phone: { ...pose, ...middle },
          phoneOn: true,
          screen,
          next: screen,
          circle: null,
          ground: field,
          flood: night ? 0 : 1,
          heat: 0,
          shadow: night ? 0.55 : 0.95,
          holes: holes.map((hole) => ({ ...hole, empty: 1 })),
          holesInNext: false,
          gap,
          press: 0,
          button: [0.5, 0.5],
          run: 0.3,
          light: night ? (close ? 0.5 : 1) : 0,
          ribbon: null,
        });
      },
      {
        pose,
        middle,
        viewport,
        dpr,
        screen,
        eye: drawing.eye,
        night: NIGHT.has(stand),
        // On a phone the thread is seen without its empty rows (THREAD_GAP).
        holes: (LEFT_BEHIND[stand] ?? []).map((hole) => (close && form === "narrow" ? { ...hole, v: hole.v - THREAD_GAP.share } : hole)),
        gap: close && form === "narrow" ? THREAD_GAP : undefined,
        field: lightOf(stand),
        close: close && form === "wide",
      },
    );
    const clip = { x: middle.x - size.width / 2, y: middle.y - size.height / 2, ...size };
    const png = await page.screenshot({ omitBackground: true, clip });
    const file = path.join(captures, `home-${name}${form === "narrow" ? "-narrow" : ""}.webp`);
    const { size: bytes, width, height } = await sharp(png).webp({ quality: 80, alphaQuality: 100, effort: 6 }).toFile(file);
    total += bytes;
    console.log(`${path.relative(repo, file)}  ${width} x ${height}  ${Math.round(bytes / 1024)} KB`);
    await context.close();
  }
}
await browser.close();
console.log(`${Math.round(total / 1024)} KB in all`);
