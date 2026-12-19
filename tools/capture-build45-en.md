# English build 45 captures for the homepage

`public/screenshots/build-45/{start,chats,servers}-phone-en.webp` come from
the app's own preview harness, not from a live account: every person in them
is a fixture (sample people).

1. A detached worktree of the app repo, so no one's checkout changes:
   `git -C ../yovoice worktree add --detach C:/Users/mfvon/dev/yo-zrzuty HEAD`
   (build 45, 3.8.1).
2. One web build per tab, in that worktree:

   ```
   flutter build web -t lib/dev/redesign_preview.dart --release \
     --dart-define=YO_PREVIEW_LOCALE=en --dart-define=YO_PREVIEW_THEME=dark \
     --dart-define=YO_PREVIEW_STATE=populated --dart-define=YO_PREVIEW_TAB=<home|chats|servers> \
     --output=C:/Users/mfvon/dev/yo-zrzuty-web/<tab>
   ```

3. Serve each folder on 127.0.0.1 and capture it with headless Chrome at
   390 × 844 CSS px, device scale 2 (SwiftShader for WebGL), then save as
   WebP, quality 88, 780 × 1688.
4. Remove the worktree when done: `git -C ../yovoice worktree remove
   C:/Users/mfvon/dev/yo-zrzuty`.
