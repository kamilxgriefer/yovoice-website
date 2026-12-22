import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "YO Voice",
    short_name: "YO Voice",
    description:
      "A voice messenger for small groups. Say it with your voice; your people listen when they have a moment.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0420",
    theme_color: "#0b0420",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
