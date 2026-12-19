"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";

import { useCinema, useSceneProgress } from "@/components/animations/cinema";
import { HOW_IT_WORKS_STEPS, HOW_IT_WORKS_WAVES } from "@/components/sections/how-it-works-copy";
import { StagePhone } from "@/components/sections/stage-phone";

/**
 * How it works: three steps. With the scroll cinema on (scroll cinema 2.0,
 * owner's choice 2026-12-06) it is a pinned stage: the steps stand on one
 * side and the phone on the other, and as the visitor scrolls the active
 * step changes and the phone's screen follows it (`StagePhone`). The scroll
 * is never taken over; the stage only follows it.
 *
 * Without the cinema (server render, reduced motion, large text on a short
 * window) the three steps are cards in a row. Both layouts keep the
 * section's id and heading, and all three steps stay in the document in
 * both, so a screen reader reads them whatever the scroll position.
 */
export function HowItWorks() {
  const cinema = useCinema();
  return cinema ? <HowItWorksCinema /> : <HowItWorksStatic />;
}

function Wave({ heights }: { heights: readonly number[] }) {
  return (
    <span className="scene-wave" aria-hidden="true">
      {heights.map((height, index) => (
        <i key={index} style={{ height: `${height}%` }} />
      ))}
    </span>
  );
}

function HowItWorksStatic() {
  return (
    <section id="how-it-works" className="scene-section" aria-labelledby="how-it-works-heading">
      <div className="frame">
        <p className="scene-kicker">Record</p>
        <h2 id="how-it-works-heading" className="scene-section-title poster-chapter-title">
          How it works
        </h2>
        <ol className="scene-steps">
          {HOW_IT_WORKS_STEPS.map((step, index) => (
            <li key={step.title} className="scene-step">
              <p className="scene-kicker scene-step-number">Step {index + 1}</p>
              <h3 className="scene-step-title">{step.title}</h3>
              <p className="scene-step-body">{step.body}</p>
              <Wave heights={HOW_IT_WORKS_WAVES[index]} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function RailSegment({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const scaleX = useTransform(progress, (value) => Math.min(1, Math.max(0, value * 3 - index)));
  return (
    <span className="stage-rail-segment">
      <motion.i style={{ scaleX }} />
    </span>
  );
}

function HowItWorksCinema() {
  const ref = useRef<HTMLElement>(null);
  const progress = useSceneProgress(ref);
  const [active, setActive] = useState(0);
  useMotionValueEvent(progress, "change", (value) => {
    setActive(value < 1 / 3 ? 0 : value < 2 / 3 ? 1 : 2);
  });

  return (
    <section ref={ref} id="how-it-works" className="stage" aria-labelledby="how-it-works-heading">
      <div className="stage-pin">
        <div className="frame stage-grid">
          <div className="stage-copy">
            <p className="scene-kicker">Record</p>
            <h2 id="how-it-works-heading" className="scene-section-title poster-chapter-title">
              How it works
            </h2>
            <span className="stage-rail" aria-hidden="true">
              {HOW_IT_WORKS_STEPS.map((step, index) => (
                <RailSegment key={step.title} progress={progress} index={index} />
              ))}
            </span>
            <ol className="stage-steps">
              {HOW_IT_WORKS_STEPS.map((step, index) => (
                <li key={step.title} className="stage-step" data-active={index === active}>
                  <span className="stage-numeral" aria-hidden="true">
                    0{index + 1}
                  </span>
                  <p className="scene-kicker scene-step-number">Step {index + 1}</p>
                  <h3 className="stage-step-title">{step.title}</h3>
                  <p className="stage-step-body">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
          <StagePhone progress={progress} />
        </div>
      </div>
    </section>
  );
}
