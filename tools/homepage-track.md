# The song behind the site

The sound deck in the corner of every page plays one song, the owner's own
"Talk the Night Through": from its first second to its last, a bar of silence,
and again. It is never cut, and nothing on a page moves its place.

| File | What it is |
| --- | --- |
| `public/audio/homepage.mp3` | The music, exactly as it was encoded, with every tag, picture and lyric taken out |
| `src/components/sound/song.json` | Its title and what was measured: length, beat, first downbeat, first sound, key, level |

Both are written by `tools/prepare-homepage-track.py`; do not edit them by hand.

## Putting in a new song

1. A finished song with a steady beat, as an MP3 (a WAV first:
   `ffmpeg -i song.wav -map 0:a -c:a libmp3lame -q:a 2 song.mp3`). Keep its
   licence with the project papers, and the original file outside the
   repository: it may carry names.
2. Install once: ffmpeg, and `pip install numpy scipy`.
3. `python3 -I tools/prepare-homepage-track.py song.mp3 --dry` only reports.
4. `python3 -I tools/prepare-homepage-track.py song.mp3 --title "Its Name"`
   writes the two files. Listen to the site page by page, then commit them
   together: the address of the song carries a mark of its contents (`?v=`),
   and browsers keep it for a year (`next.config.ts`).

When it guesses wrong:

| Wrong | Say |
| --- | --- |
| Tempo (half or double) | `--bpm 124` |
| The beat that starts a bar | `--start 12.38`, the second of any first beat |

A song whose tempo wanders is refused: the lights could not follow it.

## What the page does to it

The part of the page the visitor is in (`Scene` in `src/lib/pulse.ts`) is a
room the song is heard in: a level, a low-pass and a little more or less bass.
The numbers are `ROOMS` in `src/components/sound/player-score.ts`.

| Scenes | Room |
| --- | --- |
| `start`, `chats` | Open and clear, -18 LUFS at the deck's normal volume |
| `record` | Behind a door: the visitor is speaking. A message sent opens it on the next beat |
| `live`, `get` | The fullest: 1 dB more, and a little more bass |
| `rules`, `questions` | A little back |
| `page`: every other page | Further back, softer |

A change always lands on a bar line. Small sounds in the song's key mark a
message that lands or is sent (`player-moments.ts`), about 12 dB under the song.

## How the picture stays in time

The song streams through one `<audio>` element into Web Audio. Its
`currentTime` moves in steps and browsers disagree about where an MP3 begins,
so the player finds the song's first sound in what it plays (`sound` in
`song.json`), counts from there on the audio clock, and takes the delay of the
speakers off. It needs a song that begins from silence; the tool says so when
it does not.

The player is `src/components/sound/player.ts`, its ear `player-ear.ts`, the
arithmetic `player-score.ts`. Checks: `tests/homepage-sound.test.ts`.
