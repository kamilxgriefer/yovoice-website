# English captures of app 3.9.5 (51)

`public/screenshots/build-51/*-phone.webp`, `window-*.webp` and the three
cut-outs below come from the app's own widgets fed with fixtures, never from a
live account: every person, Server and message in them is a sample. Source:
app repo at `3fe684a`, Flutter 3.44.6, English, dark, 22 December 2026, 9:41.

`3fe684a` looks the same as the testers' 3.9.6 (52): up to the release commit
`8f1a1878` only translations were added in `lib/`. Two things in these files are
ahead of it, and neither is part of the patch here:

- On the recording screens the light round the microphone is whole instead of
  ending in a straight line. The app has this on its main branch since
  `57ac3ae`, after build 52 and after the web release, so neither shows it yet.
- The raised circle in the bottom dock has no pale rim. The app **still draws
  the rim** on its main branch (checked at `3e726e7`: the `border` of
  `yo-meniscus-bead` in `yo_floating_navigation_dock.dart`).

Captures made with this recipe alone show the straight line and the rim.

| File | Screen |
| --- | --- |
| `start-phone`, `quiet-phone` | Start with messages waiting; Start with nothing waiting |
| `chats-phone`, `servers-phone`, `friends-phone` | The other three tabs |
| `mic-phone`, `record-phone`, `stopped-phone`, `studio-phone` | Recording: before, while (people on the wheel), after, the editor |
| `send-to-phone` | The list of people a recording can go to |
| `thread-phone`, `thread-aurora-phone`, `thread-dust-phone` | One conversation with voice messages, on three backdrops |
| `live-phone` | A Friends Server's Lounge, connected, one person speaking |
| `server-<type>-phone`, `window-server-<type>` | Each Server type's own live channel, phone and computer |
| `window-start`, `window-chat` | The web app's window on a computer |
| `record-arc`, `studio-editor`, `quick-settings` | The people around the microphone, the editor and the quick settings, cut out |

Phones are 1170 x 2532 (390 x 844 at 3x), windows 2560 x 1600 or 2880 x 1800.
`home-*.webp` in the same folder are not captures: `tools/bake-home-phones.mjs`
makes them from these files, so run it again after the captures change.

1. A detached worktree of the app repo, so no one's checkout changes:
   `git -C ../yovoice worktree add --detach <app> 3fe684a`, then in it apply
   the **full** capture patch and run `flutter pub get`. The full patch is not
   here: this repository is public, the app's is private, and the patch quotes
   the app's preview harness and test files. The owner has it
   (`capture-app-screens-pelna.patch`); `tools/capture-app-screens.patch` is
   the earlier, smaller one for the preview harness only. The full patch gives
   English sample people (the same account ids everywhere, so a person keeps
   their colour), English Server names, a phone's safe areas, and `?tab=` /
   `?state=` in the preview's address.
2. A folder for the raw captures, `<raw>` (an absolute path), with a 21 second
   sound in it. Only its length is seen, in the editor:

   ```
   ffmpeg -f lavfi -i sine=frequency=220:duration=21 -ac 1 -ar 44100 -c:a aac <raw>/tone_21s.m4a
   ```

3. The tabs, in a browser. In `<app>`:

   ```
   flutter build web --debug -t lib/dev/redesign_preview.dart
   python3 -m http.server 8771 --bind 127.0.0.1 --directory build/web
   ```

   Then `node shoot.mjs <raw>`, from any folder that has Playwright and its
   Chromium. The page's own clock says 9:41:

   ```js
   import { chromium } from "playwright";
   const out = process.argv[2];
   const shots = { start: "tab=home", quiet: "tab=home&state=quiet", chats: "tab=chats", servers: "tab=servers", friends: "tab=friends" };
   const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
   for (const [name, query] of Object.entries(shots)) {
     const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, timezoneId: "UTC", colorScheme: "dark" });
     await page.clock.install({ time: new Date("2026-12-22T09:41:00Z") });
     await page.goto(`http://127.0.0.1:8771/?${query}`);
     await page.waitForTimeout(35000);
     const frames = query.startsWith("tab=home") ? 9 : 1;
     for (let i = 0; i < frames; i++) {
       await page.screenshot({ path: `${out}/${name}${frames > 1 ? `-${i}` : ""}.png` });
       await page.waitForTimeout(230);
     }
     await page.close();
   }
   await browser.close();
   ```

   The rings on Start breathe, and at their brightest the app's own row cuts
   the glow flat at the top. Of the nine frames keep the one with the weakest
   glow, as `start.png` and `quiet.png`.
4. Everything else is drawn by `flutter test`, in `<app>`. The tests read the
   computer's clock, so set `TZ` before each command to make the local time
   9:41. That holds for about a minute: on a fresh worktree the first run
   compiles longer than that, so run it once more afterwards:

   ```
   export TZ=$(python3 -c "import time; d=9*3600+41*60+5-(int(time.time())+5)%86400; a=abs(d); print('YOV%s%d:%02d:%02d' % ('-' if d>=0 else '+', a//3600, a%3600//60, a%60))")
   flutter test test/kinetyka/site_recording_capture.dart --dart-define=YO_CAPTURE_DIR=<raw>
   flutter test test/site_window_capture.dart --dart-define=YO_CAPTURE_DIR=<raw>
   flutter test test/slim_servers_capture.dart \
     --dart-define=YO_CAPTURE_DIR=<raw> --dart-define=YO_SERVERS_EXTENDED=true \
     --name '(workspace|template-[a-z]+)_(390|1440)_dark_pl_100_(connected|live)$'
   ```

   (`pl` in those names is only the harness's own file naming.) The last one
   also writes a few pictures no page uses; the next step ignores them.
5. The website's files, from the raw ones. The first script draws the status
   bar and the home indicator into the phones' safe areas and saves WebP,
   quality 84; the second makes the three cut-outs and needs numpy as well as
   Pillow:

   ```
   python3 tools/capture-app-screens-frame.py <raw> <app> public/screenshots/build-51
   python3 tools/capture-app-screens-extras.py <raw> public/screenshots/build-51
   ```

6. The dev server keeps resized copies of files whose name did not change:
   delete `.next/dev/cache/images` and look in a fresh browser window.
7. Stop the server from step 3 and remove the worktree:
   `git -C ../yovoice worktree remove --force <app>`.

The five `*-phone-en.webp` files in the same folder are an earlier set, taken
from app commit `5f96df28` with `tools/capture-app-screens.mjs` (Chrome on
Windows, port 8751). Only the retired spatial homepage uses them.
