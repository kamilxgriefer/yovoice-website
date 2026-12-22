import Image from "next/image";

import { cn } from "@/lib/utils/cn";
import styles from "./app-shot.module.css";

/**
 * A real screen of the app, at a generous size. The corner follows the
 * picture's own width, so a phone is always a phone: 40 px on a 360 px wide
 * phone, smaller on a small one. The captures live in
 * `public/screenshots/build-51` (see tools/capture-app-screens.md); every
 * person in them is a sample, and the page says so near the picture.
 */
const SIZES = {
  phone: { width: 1170, height: 2532 },
  window: { width: 2560, height: 1600 },
  server: { width: 2880, height: 1800 },
} as const;

export type AppShotKind = keyof typeof SIZES;

export function AppShot({
  kind = "phone",
  name,
  alt,
  sizes,
  preload = false,
  className,
}: {
  kind?: AppShotKind;
  /** File name in `public/screenshots/build-51`, without the extension. */
  name: string;
  alt: string;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={`/screenshots/build-51/${name}.webp`}
      alt={alt}
      {...SIZES[kind]}
      sizes={sizes}
      preload={preload}
      className={cn(styles.shot, kind === "phone" ? styles.phone : styles.window, className)}
    />
  );
}
