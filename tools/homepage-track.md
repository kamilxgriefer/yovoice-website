# The song behind the site

`public/audio/homepage.mp3` and `homepage.json` are what the sound deck plays.
Both are written by `tools/prepare-homepage-track.py`; do not edit them by
hand. They are not there yet: the site waits for the owner's own track, and
until then the deck shows the motion switch only (`MUSIC` in
`src/components/sound/music.ts`).

## Putting in a new song

1. A finished song of 2 to 4 minutes with a steady beat, an intro, a build and
   a drop, as WAV or a good MP3. Keep its licence with the project papers.
2. Install once: ffmpeg, and `pip install numpy scipy`.
3. `python3 tools/prepare-homepage-track.py song.wav public/audio --dry` only
   reports: tempo, first downbeat, key, a chart of the song's energy, the
   passages it would use, and how each loop closes.
4. Run it again without `--dry`, listen to the site scene by scene, commit the
   two files together (the JSON names the MP3 by its contents) with `MUSIC`
   set to `true`.

When it guesses wrong:

| Wrong | Say |
| --- | --- |
| Tempo (half or double) | `--bpm 124` |
| The beat that starts a bar | `--start 12.38`, the second of any first beat |
| A passage | `--use drop=32:16`: name, first bar, bars (4, 8 or 16), as in the chart; repeat for more |

`CLICK` next to a passage means its loop can be heard closing: move it by four
bars with `--use`. The notes at the end say when the tool is not sure.

## What plays where

| Passage | Scenes (`src/lib/pulse.ts`) |
| --- | --- |
| `intro`, then `soft` | `start` |
| `build`, then `drop` | `record`; a message sent lets the drop in at the next bar |
| `verse` | `chats` |
| `drop` | `live`, `get` (or `outro`, if one is given with `--use`) |
| `soft`, then `intro` | `rules`, `questions` |
| `verse`, then `soft`, quieter and darker | `page`: every other page |

This table is `SCENES` in the tool. A scene whose passage is missing plays the
nearest one.

## How it stays in time

- Every passage is stretched by a hair (well under a hundredth of a semitone
  for a steady song) so that a beat is a whole number of samples at 48 kHz.
- Each one is stored with the beat before it (`lead`, for the change of
  passage) and loops from just before its last bar line (`wrap`), where the
  end was melted into that same lead.
- The first 0.25 s hold one short pulse that is never played: browsers put
  different amounts of silence in front of an MP3, and the pulse tells the
  player how much (`mark`).
- `gain` brings the drop to -18 LUFS at the deck's normal volume, the calm
  passages up to 4 dB below it.

The player is `src/components/sound/player.ts` (sound), `player-score.ts` (bar
lines and scenes), `player-moments.ts` (the small sounds, in the song's key).
Checks: `tests/homepage-sound.test.ts`.
