/**
 * Whether the site has its song. The owner decided on 2026-12-22 that the
 * site waits for their own track: until it is in public/audio, the deck shows
 * the motion switch only, with no knob, no display and nothing to load.
 *
 * To turn the music on: prepare the track (tools/homepage-track.md), then set
 * this to true. tests/homepage-sound.test.ts checks that the two go together.
 */
export const MUSIC: boolean = false;
