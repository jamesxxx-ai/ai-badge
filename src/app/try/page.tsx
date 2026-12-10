import { createDemoProfile } from "@/lib/demo-profile";
import { BadgePlayground } from "@/components/BadgePlayground";

export const metadata = { title: "Try your personal page — Here" };

export default function TryPage() {
  return <BadgePlayground initial={createDemoProfile()} />;
}
