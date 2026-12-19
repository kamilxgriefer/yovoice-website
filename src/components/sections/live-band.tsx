"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { useCinema, useSceneProgress } from "@/components/animations/cinema";

/**
 * The red live band that hands Servers to their own route. With the scroll
 * cinema on, the red floods the band from its dot as it scrolls up to the
 * middle of the window (scrubbed, never on its own); before the flood the
 * band is a dark surface with the same white text, so the text is readable
 * at every point. Without the cinema it is drawn flooded.
 */
export function LiveBand() {
  const cinema = useCinema();
  return (
    <section id="servers" className="scene-section" aria-labelledby="live-band-heading">
      <div className="frame">{cinema ? <LiveBandCinema /> : <div className="scene-live"><LiveBandContent /></div>}</div>
    </section>
  );
}

function LiveBandContent() {
  return (
    <>
      <span className="scene-live-dot" aria-hidden="true" />
      <div className="scene-live-copy">
        <h2 id="live-band-heading" className="scene-live-title">
          Your group&apos;s Server, sometimes live
        </h2>
        <p className="scene-live-body">
          Voice and text channels for the people you invite. Drop in when
          someone is already talking.
        </p>
      </div>
      <Link href="/servers" className="scene-live-action focus-ring">
        See Servers
        <ArrowRight className="arrow-nudge size-4" aria-hidden="true" />
      </Link>
    </>
  );
}

function LiveBandCinema() {
  const ref = useRef<HTMLDivElement>(null);
  const progress = useSceneProgress(ref, ["start end", "center center"]);
  const clipPath = useTransform(progress, (value) => `circle(${(Math.max(0, value) * 160).toFixed(2)}% at 2.4rem 50%)`);
  return (
    <div ref={ref} className="scene-live scene-live-cinema">
      <motion.span className="scene-live-flood" style={{ clipPath }} aria-hidden="true" />
      <LiveBandContent />
    </div>
  );
}
