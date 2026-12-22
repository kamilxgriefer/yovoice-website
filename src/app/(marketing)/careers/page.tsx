import { PenLine } from "lucide-react";

import { AddressLine } from "@/components/marketing/address-line";
import { PageHero } from "@/components/marketing/page-hero";
import { createPageMetadata } from "@/lib/seo/metadata";

import s from "./careers.module.css";

export const metadata = createPageMetadata({
  title: "Careers",
  description: "There are no open roles at YO Voice right now. We'd still like to hear from you.",
  path: "/careers",
});

const EMAIL = "careers@yovoice.app";
const SUBJECT = "Interested in YO Voice";
// The letter on the page is the letter the button starts for you.
const LETTER = "Hi, I'm \nI'm good at \nI'd like to work with you because ";
const START_LETTER = `mailto:${EMAIL}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(LETTER)}`;

export default function CareersPage() {
  return (
    <>
      <PageHero
        bend="loop"
        title="No open roles right now"
        description="YO Voice is a small team shipping fast. We're not actively hiring today, but that changes as the product grows, and we'd rather hear from good people early than post a job listing late."
      />
      <section className={`frame ${s.section}`} aria-labelledby="first-in-line">
        <div className={s.intro}>
          <h2 id="first-in-line" className="display-section">Want to be first in line?</h2>
          <p>Send us a note with what you do and why YO Voice interests you. Three lines are enough.</p>
        </div>

        {/* The blanks are drawn; a screen reader hears where one is. */}
        <div className={s.letter}>
          <p>
            <span>Hi, I&apos;m <Blank says="your name" />.</span>{" "}
            <span>I&apos;m good at <Blank says="what you do" />.</span>{" "}
            <span>I&apos;d like to work with you because <Blank says="your reason" />.</span>
          </p>
          <a href={START_LETTER} className="premium-button focus-ring">
            <PenLine className="size-4" aria-hidden="true" /> Start this email
          </a>
        </div>

        <div className={s.send}>
          <AddressLine email={EMAIL} subject={SUBJECT} />
          <p>We keep every message and reach out when a role fits.</p>
        </div>
      </section>
    </>
  );
}

function Blank({ says }: { says: string }) {
  return (
    <span className={s.blank}>
      <span className="sr-only">({says})</span>
    </span>
  );
}
