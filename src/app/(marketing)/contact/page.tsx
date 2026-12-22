import { AddressLine } from "@/components/marketing/address-line";
import { PageHero } from "@/components/marketing/page-hero";
import { createPageMetadata } from "@/lib/seo/metadata";

import s from "./contact.module.css";

export const metadata = createPageMetadata({
  title: "Contact",
  description: "Get in touch with the YO Voice team.",
  path: "/contact",
});

const channels = [
  {
    title: "Help and feedback",
    description: "Questions, feedback or something not working right.",
    // The support address the app shows in Settings, Contact support.
    email: "support@yovoice.app",
  },
  {
    title: "Safety",
    description: "Report harassment, abuse or a safety concern.",
    email: "safety@yovoice.app",
  },
  {
    title: "Your data",
    description: "Data access, export or deletion requests.",
    email: "privacy@yovoice.app",
  },
  {
    title: "Business and press",
    description: "Partnerships, press inquiries and business questions.",
    email: "press@yovoice.app",
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        bend="loop"
        title="Talk to us"
        description="Pick the right inbox and we'll get back to you as soon as we can. A real person reads every message."
      />
      <section className={`frame ${s.section}`} aria-label="Our addresses">
        <ul className={s.list}>
          {channels.map(({ title, description, email }) => (
            <li key={email} className={s.row}>
              <div className={s.about}>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
              <AddressLine email={email} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
