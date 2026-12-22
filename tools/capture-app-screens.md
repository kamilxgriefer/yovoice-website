# English app captures for the homepage

`public/screenshots/build-51/{start,chats,record,servers,friends}-phone-en.webp` come from
the app's own preview harness, not from a live account: every person in them
is a fixture (sample people). Taken 2026-12-22 from app commit `5f96df28`:
3.9.5 (51) plus the new logo (app ADR-288) and the people-first Start (ADR-289).

1. A detached worktree of the app repo, so no one's checkout changes:
   `git -C ../yovoice worktree add --detach C:/Users/mfvon/dev/yo-zrzuty HEAD`.
   Then, in that worktree only (never in the app repo's own checkout),
   `git apply <website>/tools/capture-app-screens.patch`: the harness's sample
   people, Servers and messages become English ones (the site is English
   everywhere), the preview gets a phone's safe areas (47 px above, 34 px
   below), so nothing sits under the device's rounded corners, and the screen
   is picked in the address (`?state=populated&tab=chats`), so one run serves
   all five.
2. One debug run in that worktree (a release build of the preview harness
   shows a grey screen: its mock platform refuses release mode):

   ```
   flutter run -d web-server --web-port=8751 --web-hostname=127.0.0.1 \
     -t lib/dev/redesign_preview.dart \
     --dart-define=YO_PREVIEW_LOCALE=en --dart-define=YO_PREVIEW_THEME=dark
   ```

3. `node tools/capture-app-screens.mjs <png folder> e-home e-chats e-empty e-servers e-friends`
   captures them with headless Chrome at 390 × 844 CSS px, device scale 2
   (PNG, 780 × 1688). `e-empty` is the quiet Start, the site's `record`. The
   first page after a start can come out blank: run that one again. Then
   `python tools/capture-app-screens-frame.py <png folder> public/screenshots/build-51`
   draws the status bar and the home indicator into the safe areas and saves
   WebP, quality 88. The callouts' heights in
   `src/components/spatial/spatial-chapters.ts` point at things on these
   files: check them after a new capture.
4. Remove the worktree when done: `git -C ../yovoice worktree remove
   C:/Users/mfvon/dev/yo-zrzuty`.
