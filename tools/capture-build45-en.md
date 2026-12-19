# English build 45 captures for the homepage

`public/screenshots/build-45/{start,chats,record,servers,friends}-phone-en.webp` come from
the app's own preview harness, not from a live account: every person in them
is a fixture (sample people).

1. A detached worktree of the app repo, so no one's checkout changes:
   `git -C ../yovoice worktree add --detach C:/Users/mfvon/dev/yo-zrzuty HEAD`
   (build 45, 3.8.1). Then, in that worktree only (never in the app repo's
   own checkout), `git apply <website>/tools/capture-build45-en.patch`: the
   harness's sample people, Servers and messages become English ones (the
   site is English everywhere), and the preview gets a phone's safe areas
   (47 px above, 34 px below), so nothing sits under the device's rounded
   corners.
2. One debug run per tab, in that worktree (a release build of the preview
   harness shows a grey screen: its mock platform refuses release mode):

   ```
   flutter run -d web-server --web-port=8751 --web-hostname=127.0.0.1 \
     -t lib/dev/redesign_preview.dart \
     --dart-define=YO_PREVIEW_LOCALE=en --dart-define=YO_PREVIEW_THEME=dark \
     --dart-define=YO_PREVIEW_STATE=<populated|empty> \
     --dart-define=YO_PREVIEW_TAB=<home|chats|servers|friends>
   ```

   `start`, `chats`, `servers` and `friends` are the `populated` state of the
   `home`, `chats`, `servers` and `friends` tabs; `record` is the `empty`
   state of `home` (the quiet Start with its Record button).
3. Capture it with headless Chrome over the DevTools protocol at 390 × 844
   CSS px, device scale 2 (SwiftShader for WebGL), waiting about 45 s for
   the debug build to draw (PNG, 780 × 1688), then
   `python tools/capture-build45-frame.py <png folder> public/screenshots/build-45`
   draws the status bar and the home indicator into the safe areas and saves
   WebP, quality 88. The callouts' heights in
   `src/components/spatial/spatial-chapters.ts` are measured on these files:
   re-measure them after a new capture.
4. Remove the worktree when done: `git -C ../yovoice worktree remove
   C:/Users/mfvon/dev/yo-zrzuty`.
