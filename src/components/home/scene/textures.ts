import { Texture, type OGLRenderingContext } from "ogl";

import startPhone from "@/../public/screenshots/build-51/start-phone.webp";
import micPhone from "@/../public/screenshots/build-51/mic-phone.webp";
import recordPhone from "@/../public/screenshots/build-51/record-phone.webp";
import threadPhone from "@/../public/screenshots/build-51/thread-phone.webp";
import livePhone from "@/../public/screenshots/build-51/live-phone.webp";
import friendsPhone from "@/../public/screenshots/build-51/server-friends-phone.webp";
import communityPhone from "@/../public/screenshots/build-51/server-community-phone.webp";
import podcastPhone from "@/../public/screenshots/build-51/server-podcast-phone.webp";
import familyPhone from "@/../public/screenshots/build-51/server-family-phone.webp";
import companyPhone from "@/../public/screenshots/build-51/server-company-phone.webp";

/** Every picture the phone can show. Imported, so its address changes with its contents (see ../pictures.ts). */
const SCREENS = {
  start: startPhone,
  mic: micPhone,
  record: recordPhone,
  thread: threadPhone,
  live: livePhone,
  friends: friendsPhone,
  community: communityPhone,
  podcast: podcastPhone,
  family: familyPhone,
  company: companyPhone,
} as const;
export type ScreenName = keyof typeof SCREENS;

/** The capture itself, or on a small screen the copy Next makes at that size. */
function address(name: ScreenName, width: number): string {
  const { src } = SCREENS[name];
  if (width >= 1170) return src;
  // A host may mark the address with its deployment (`?dpl=`): that mark belongs to the request, not to the picture.
  const [picture, mark] = src.split("?");
  return `/_next/image?url=${encodeURIComponent(picture)}&w=${width}&q=75${mark ? `&${mark}` : ""}`;
}

/** Decodes off the main thread where the browser can. Rows stay top first. */
export async function loadBitmap(src: string): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    const response = await fetch(src);
    if (!response.ok) throw new Error(`${src}: ${response.status}`);
    const blob = await response.blob();
    try {
      return await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
    } catch {
      return createImageBitmap(blob);
    }
  }
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

export function makeTexture(gl: OGLRenderingContext, image: ImageBitmap | HTMLImageElement): Texture {
  const texture = new Texture(gl, {
    // ogl hands the image straight to texImage2D, which takes a bitmap; its types do not say so.
    image: image as HTMLImageElement,
    generateMipmaps: true,
    flipY: false,
    premultiplyAlpha: false,
    minFilter: gl.LINEAR_MIPMAP_LINEAR,
    magFilter: gl.LINEAR,
    wrapS: gl.CLAMP_TO_EDGE,
    wrapT: gl.CLAMP_TO_EDGE,
    anisotropy: gl.renderer.parameters.maxAnisotropy ? Math.min(8, gl.renderer.parameters.maxAnisotropy) : 0,
  });
  // Upload now, between two frames, instead of in the frame that first shows it.
  texture.update(0);
  if ("close" in image) image.close();
  return texture;
}

/**
 * The screens in memory: the one on the phone and its neighbours in the story.
 * One full capture is 16 MB on the graphics card, so the rest is let go.
 */
export class ScreenLibrary {
  private readonly ready = new Map<ScreenName, Texture>();
  private readonly coming = new Map<ScreenName, Promise<void>>();
  private wanted = new Set<ScreenName>();
  /** No longer wanted, but perhaps still on the phone. */
  private leaving: Texture[] = [];

  constructor(
    private readonly gl: OGLRenderingContext,
    /** Width of the pictures to fetch, in pixels. */
    private readonly width: number,
    /** Told when a picture has arrived, so a paused scene draws once more. */
    private readonly arrived: () => void,
  ) {}

  get(name: ScreenName): Texture | undefined {
    return this.ready.get(name);
  }

  load(name: ScreenName): Promise<void> {
    if (this.ready.has(name)) return Promise.resolve();
    let promise = this.coming.get(name);
    if (!promise) {
      promise = loadBitmap(address(name, this.width))
        .then((image) => {
          if (this.wanted.has(name) || !this.ready.size) {
            this.ready.set(name, makeTexture(this.gl, image));
            this.arrived();
          }
        })
        .finally(() => this.coming.delete(name));
      this.coming.set(name, promise);
    }
    return promise;
  }

  /** Keep these and fetch what is missing; everything else leaves the card with the next `sweep`. */
  keep(names: readonly ScreenName[]) {
    if (names.length === this.wanted.size && names.every((name) => this.wanted.has(name))) return;
    this.wanted = new Set(names);
    for (const [name, texture] of this.ready) {
      if (this.wanted.has(name)) continue;
      this.leaving.push(texture);
      this.ready.delete(name);
    }
    // A picture that is late, or does not come, leaves the one before it on the phone.
    for (const name of names) void this.load(name).catch(() => undefined);
  }

  /** Lets go of the pictures nothing shows any more. */
  sweep(shown: readonly (Texture | null)[]) {
    if (!this.leaving.length) return;
    this.leaving = this.leaving.filter((texture) => {
      if (shown.includes(texture)) return true;
      this.gl.deleteTexture(texture.texture);
      return false;
    });
  }

  dispose() {
    this.wanted.clear();
    this.sweep([]);
    for (const texture of this.ready.values()) this.gl.deleteTexture(texture.texture);
    this.ready.clear();
  }
}
