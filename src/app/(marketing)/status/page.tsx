import { LiveStatus } from "@/components/marketing/live-status";
import { PageHero } from "@/components/marketing/page-hero";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "System Status",
  description:
    "A live check of the YO Voice website, with links to the Firebase, LiveKit and Vercel status pages.",
  path: "/status",
});

export default function StatusPage() {
  return (
    <>
      <PageHero
        title="Is it working?"
        description="Every time you open this page it asks the website, and shows you the answer it got."
      />
      <LiveStatus />
    </>
  );
}
