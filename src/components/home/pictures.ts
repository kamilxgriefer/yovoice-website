import type { StaticImageData } from "next/image";

import startWide from "@/../public/screenshots/build-51/home-start.webp";
import startNarrow from "@/../public/screenshots/build-51/home-start-narrow.webp";
import recordWide from "@/../public/screenshots/build-51/home-record.webp";
import recordNarrow from "@/../public/screenshots/build-51/home-record-narrow.webp";
import chatsWide from "@/../public/screenshots/build-51/home-chats.webp";
import chatsNarrow from "@/../public/screenshots/build-51/home-chats-narrow.webp";
import liveWide from "@/../public/screenshots/build-51/home-live.webp";
import liveNarrow from "@/../public/screenshots/build-51/home-live-narrow.webp";
import getWide from "@/../public/screenshots/build-51/home-get.webp";
import getNarrow from "@/../public/screenshots/build-51/home-get-narrow.webp";
import friendsWide from "@/../public/screenshots/build-51/home-server-friends.webp";
import friendsNarrow from "@/../public/screenshots/build-51/home-server-friends-narrow.webp";
import communityWide from "@/../public/screenshots/build-51/home-server-community.webp";
import communityNarrow from "@/../public/screenshots/build-51/home-server-community-narrow.webp";
import podcastWide from "@/../public/screenshots/build-51/home-server-podcast.webp";
import podcastNarrow from "@/../public/screenshots/build-51/home-server-podcast-narrow.webp";
import familyWide from "@/../public/screenshots/build-51/home-server-family.webp";
import familyNarrow from "@/../public/screenshots/build-51/home-server-family-narrow.webp";
import companyWide from "@/../public/screenshots/build-51/home-server-company.webp";
import companyNarrow from "@/../public/screenshots/build-51/home-server-company-narrow.webp";

import type { StandName } from "./places";

/**
 * The pictures of the phone for the still page, two drawings of each. They are
 * imported, not named: the build then gives every file an address made from
 * its contents, so a picture that was baked again (tools/bake-home-phones.mjs)
 * can never be answered with an older copy of another size from a cache.
 */
export const PHONES: Record<StandName, { wide: StaticImageData; narrow: StaticImageData }> = {
  start: { wide: startWide, narrow: startNarrow },
  record: { wide: recordWide, narrow: recordNarrow },
  chats: { wide: chatsWide, narrow: chatsNarrow },
  live: { wide: liveWide, narrow: liveNarrow },
  get: { wide: getWide, narrow: getNarrow },
  friends: { wide: friendsWide, narrow: friendsNarrow },
  community: { wide: communityWide, narrow: communityNarrow },
  podcast: { wide: podcastWide, narrow: podcastNarrow },
  family: { wide: familyWide, narrow: familyNarrow },
  company: { wide: companyWide, narrow: companyNarrow },
};
