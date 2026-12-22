import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AddressLine } from "@/components/marketing/address-line";
import { PageHero } from "@/components/marketing/page-hero";
import { createPageMetadata } from "@/lib/seo/metadata";

import s from "./help-center.module.css";

export const metadata = createPageMetadata({
  title: "Help Center",
  description: "Say what's wrong in your own words and go straight to the answer.",
  path: "/help-center",
});

// Each topic is what a person would say, and each link is an answer to it.
// A /faq#… link opens that question; tests/help-and-contact.test.ts checks
// that every one of them exists.
const topics = [
  {
    says: "I'm new here.",
    answers: [
      { href: "/faq#free", label: "Is YO Voice free?" },
      { href: "/faq#add-someone", label: "How do I add someone from Chats?" },
      { href: "/faq#gifs", label: "Can I use GIFs yet?" },
    ],
  },
  {
    says: "I can't get in.",
    answers: [
      { href: "/forgot-password", label: "Reset your password" },
      { href: "/faq#verify-email", label: "Do I need to verify my email?" },
      { href: "/status", label: "Check that the website is up" },
    ],
  },
  {
    says: "My group needs a place.",
    answers: [
      { href: "/faq#create-server", label: "Can I create a Server today?" },
      { href: "/faq#server-types", label: "What are the five Server types?" },
      { href: "/faq#server-limit", label: "How many Servers can I own?" },
    ],
  },
  {
    says: "I want it on my phone.",
    answers: [
      { href: "/faq#phone-apps", label: "Can I get YO Voice on my phone?" },
      { href: "/download", label: "Where YO Voice runs" },
    ],
  },
  {
    says: "My call was bad.",
    answers: [
      { href: "/faq#calls", label: "Are calls guaranteed to be smooth?" },
      { href: "/contact", label: "Tell us what happened" },
    ],
  },
  {
    says: "Someone is bothering me.",
    answers: [
      { href: "/faq#block-someone", label: "How do I block someone?" },
      { href: "/faq#who-can-message", label: "Who can send me messages?" },
      { href: "/safety#report", label: "Report it to us" },
    ],
  },
  {
    says: "I want to leave.",
    answers: [
      { href: "/delete-account", label: "Delete your account" },
      { href: "/privacy", label: "What we collect and keep" },
    ],
  },
];

export default function HelpCenterPage() {
  return (
    <>
      <PageHero
        bend="loop"
        title="How can we help?"
        description="Find the sentence that sounds like you and go straight to the answer."
      />
      <section className={`frame ${s.section}`} aria-label="Topics">
        <ul className={s.topics}>
          {topics.map(({ says, answers }) => (
            <li key={says} className={s.topic}>
              <h2 className="display-section">{says}</h2>
              <ul className={s.answers}>
                {answers.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className={`${s.answer} focus-ring`}>
                      {label}
                      <ArrowRight className="arrow-nudge size-5 shrink-0" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        <div className={s.person}>
          <h2 className="display-section">Still stuck?</h2>
          <p>Email us directly and a real person will get back to you.</p>
          <AddressLine email="support@yovoice.app" />
        </div>
      </section>
    </>
  );
}
