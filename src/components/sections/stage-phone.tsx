"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { ArrowUp, ChevronLeft, House, MessageCircle, Mic, Pause, Play, Search, User, Users } from "lucide-react";

/**
 * The phone of the How it works stage (scroll cinema 2.0, owner's choice
 * 2026-12-06). Its screen follows the stage's scroll progress (0..1) through
 * the three steps, in the app's own palette:
 *
 * 1. Record (0 → ⅓): Start, then the "Send a voice message" picker rises
 *    (app ADR-269) and one conversation is picked; its recorder draws the
 *    wave as the visitor scrolls.
 * 2. Send it (⅓ → ⅔): the voice message lands in the chat.
 * 3. Listen (⅔ → 1): a voice reply arrives and plays as the visitor scrolls.
 *
 * A labelled illustration: every person is a grey placeholder (no names,
 * photos, counts or online states), and the only number is the recorder's
 * running clock, which belongs to the drawing. Nothing moves unless the page
 * scrolls, and the whole stage only exists while the scroll cinema is on.
 */

const BARS = [34, 58, 76, 46, 88, 62, 40, 70, 92, 54, 36, 66, 80, 48, 30, 60, 84, 50, 72, 42, 64, 86, 38, 56];
const REPLY = [44, 70, 52, 84, 36, 62, 90, 58, 40, 74, 48, 66, 30, 78, 56, 88, 46, 60, 34, 72];

/** Clamped 0..1 position of `value` between `from` and `to`. */
function span(value: number, from: number, to: number) {
  return Math.min(1, Math.max(0, (value - from) / (to - from)));
}

function Placeholder({ wide = false }: { wide?: boolean }) {
  return (
    <span className="stage-row">
      <i className="scene-phone-avatar" />
      <span>
        <i className="scene-phone-bar scene-phone-bar-name" />
        <i className={wide ? "scene-phone-bar" : "scene-phone-bar stage-bar-short"} />
      </span>
    </span>
  );
}

function RecordedBar({ progress, index, height }: { progress: MotionValue<number>; index: number; height: number }) {
  // The wave is drawn from left to right while the visitor "says it".
  const at = 0.19 + (index / BARS.length) * 0.11;
  const scaleY = useTransform(progress, (value) => 0.12 + 0.88 * span(value, at, at + 0.012));
  return <motion.i style={{ height: `${height}%`, scaleY }} />;
}

function ChatHeader() {
  return (
    <div className="stage-chat-header">
      <ChevronLeft className="stage-icon" strokeWidth={2.4} />
      <i className="scene-phone-avatar stage-avatar-small" />
      <i className="scene-phone-bar scene-phone-bar-name stage-header-name" />
    </div>
  );
}

export function StagePhone({ progress }: { progress: MotionValue<number> }) {
  // Which screen is up: Start + picker, recorder, chat.
  const pickerOpacity = useTransform(progress, [0.15, 0.18], [1, 0]);
  const recorderOpacity = useTransform(progress, [0.15, 0.18, 0.36, 0.4], [0, 1, 1, 0]);
  const chatOpacity = useTransform(progress, [0.36, 0.4], [0, 1]);

  // Step 1: the picker rises over Start and one conversation is picked.
  const sheetY = useTransform(progress, (value) => `${(1 - span(value, 0.02, 0.09)) * 100}%`);
  const picked = useTransform(progress, [0.1, 0.13], [0, 1]);
  const recordGlow = useTransform(progress, [0, 0.02, 0.05], [0, 1, 0]);

  // The recorder: a running clock and the send button lighting up.
  const seconds = useTransform(progress, (value) => {
    const s = Math.round(span(value, 0.19, 0.3) * 12);
    return `0:${s.toString().padStart(2, "0")}`;
  });
  const sendLit = useTransform(progress, [0.3, 0.33], [0, 1]);

  // Step 2: the voice message flies up into the chat.
  const sentY = useTransform(progress, (value) => `${(1 - span(value, 0.37, 0.46)) * 140}%`);
  const sentOpacity = useTransform(progress, [0.37, 0.41], [0, 1]);

  // Step 3: a voice reply arrives and plays.
  const replyY = useTransform(progress, (value) => `${(1 - span(value, 0.68, 0.74)) * 30}%`);
  const replyOpacity = useTransform(progress, [0.68, 0.72], [0, 1]);
  const played = useTransform(progress, (value) => `inset(0 ${((1 - span(value, 0.77, 0.96)) * 100).toFixed(2)}% 0 0)`);
  const playIcon = useTransform(progress, (value) => (value >= 0.77 && value < 0.96 ? 0 : 1));
  const pauseIcon = useTransform(playIcon, (value) => 1 - value);

  return (
    <figure className="scene-phone-figure stage-phone-figure">
      <div
        className="scene-phone"
        role="img"
        aria-label="Illustration of YO Voice following the three steps: picking a conversation and recording, the voice message landing in the chat, and a voice reply playing. The people are grey placeholders."
      >
        <div className="scene-phone-screen" aria-hidden="true">
          <div className="scene-phone-status">
            <span>9:41</span>
            <span className="scene-phone-status-dots">
              <i />
              <i />
              <b />
            </span>
          </div>

          {/* 1a. Start, then the picker. */}
          <motion.div className="stage-screen" style={{ opacity: pickerOpacity }}>
            <div className="scene-phone-body">
              <p className="scene-kicker scene-phone-kicker">Saturday · 20:41</p>
              <p className="scene-phone-title">
                <span className="scene-gradient">Quiet.</span>
              </p>
              <p className="scene-phone-line">Record something for your friends</p>
              <span className="scene-phone-cta stage-cta">
                <motion.i className="stage-cta-glow" style={{ opacity: recordGlow }} />
                <Mic className="size-[1.1em]" strokeWidth={2.4} />
                Record
              </span>
            </div>
            <div className="scene-phone-dock">
              <span className="scene-phone-dock-on">
                <House className="size-5" strokeWidth={2.2} />
              </span>
              <MessageCircle className="size-5" strokeWidth={2} />
              <Mic className="size-5" strokeWidth={2} />
              <Users className="size-5" strokeWidth={2} />
              <User className="size-5" strokeWidth={2} />
            </div>
            <motion.div className="stage-sheet" style={{ y: sheetY }}>
              <i className="stage-grabber" />
              <p className="stage-sheet-title">Send a voice message</p>
              <span className="stage-search">
                <Search className="stage-icon" strokeWidth={2.2} />
                <i className="scene-phone-bar stage-bar-short" />
              </span>
              <span className="stage-pick">
                <motion.i className="stage-pick-on" style={{ opacity: picked }} />
                <Placeholder wide />
              </span>
              <Placeholder />
              <Placeholder wide />
              <Placeholder />
            </motion.div>
          </motion.div>

          {/* 1b. The recorder of the picked conversation. */}
          <motion.div className="stage-screen" style={{ opacity: recorderOpacity }}>
            <ChatHeader />
            <div className="stage-recorder">
              <p className="stage-recording">
                <i className="stage-rec-dot" />
                Recording
                <motion.span className="stage-clock">{seconds}</motion.span>
              </p>
              <span className="stage-wave stage-wave-rec">
                {BARS.map((height, index) => (
                  <RecordedBar key={index} progress={progress} index={index} height={height} />
                ))}
              </span>
              <span className="stage-send">
                <motion.i className="stage-send-lit" style={{ opacity: sendLit }} />
                <ArrowUp className="stage-icon" strokeWidth={2.6} />
              </span>
            </div>
          </motion.div>

          {/* 2 and 3. The chat: the message lands, then a reply plays. */}
          <motion.div className="stage-screen" style={{ opacity: chatOpacity }}>
            <ChatHeader />
            <div className="stage-thread">
              <motion.span className="stage-bubble stage-bubble-mine" style={{ y: sentY, opacity: sentOpacity }}>
                <Play className="stage-icon" strokeWidth={2.4} fill="currentColor" />
                <span className="stage-wave">
                  {BARS.slice(0, 18).map((height, index) => (
                    <i key={index} style={{ height: `${height}%` }} />
                  ))}
                </span>
                <span className="stage-length">0:12</span>
              </motion.span>
              <motion.span className="stage-bubble stage-bubble-theirs" style={{ y: replyY, opacity: replyOpacity }}>
                <span className="stage-play">
                  <motion.span style={{ opacity: playIcon }}>
                    <Play className="stage-icon" strokeWidth={2.4} fill="currentColor" />
                  </motion.span>
                  <motion.span style={{ opacity: pauseIcon }}>
                    <Pause className="stage-icon" strokeWidth={2.4} fill="currentColor" />
                  </motion.span>
                </span>
                <span className="stage-wave stage-wave-reply">
                  {REPLY.map((height, index) => (
                    <i key={index} style={{ height: `${height}%` }} />
                  ))}
                  <motion.span className="stage-played" style={{ clipPath: played }}>
                    {REPLY.map((height, index) => (
                      <i key={index} style={{ height: `${height}%` }} />
                    ))}
                  </motion.span>
                </span>
              </motion.span>
            </div>
            <div className="stage-composer">
              <i className="scene-phone-bar" />
              <span className="stage-mic">
                <Mic className="stage-icon" strokeWidth={2.4} />
              </span>
            </div>
          </motion.div>

        </div>
      </div>
      <figcaption className="scene-phone-caption">
        Illustration: the people are placeholders.
      </figcaption>
    </figure>
  );
}
