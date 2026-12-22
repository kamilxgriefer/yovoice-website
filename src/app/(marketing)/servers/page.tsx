import { ServersLanding } from "@/components/servers/servers-landing";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Servers for friends, family, communities and teams",
  description: "Keep a place for your people: voice channels to drop into and text channels to catch up in. Five types of Server, free to make and free to join.",
  path: "/servers",
});

export default function ServersPage() {
  return <ServersLanding />;
}
