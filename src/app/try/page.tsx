import { createDemoProfile } from "@/lib/demo-profile";
import { BadgePlayground } from "@/components/BadgePlayground";

export const metadata = { title: "体验我的 AI 名片 — AI Badge" };

export default function TryPage() {
  return <BadgePlayground initial={createDemoProfile()} />;
}
