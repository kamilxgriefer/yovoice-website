import { readFileSync } from "node:fs";
import { join } from "node:path";

export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

/**
 * The picture that travels with a link to the site. It is drawn once by
 * `tools/share-card.mjs` (same font, colours and phone as the homepage) and
 * served from this address, which every page's metadata names.
 */
export default function OpengraphImage() {
  const card = readFileSync(join(process.cwd(), "public/share-card.jpg"));
  return new Response(new Uint8Array(card), {
    headers: { "Content-Type": contentType },
  });
}
