import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { HereFooter } from "@/components/HereElements";
import { LoginActionPanel } from "@/components/LoginActionPanel";
import { getCurrentUser } from "@/lib/auth";
import { isPublicPreview } from "@/lib/deployment-mode";
import { isProviderConfigured } from "@/lib/providers/oauth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Create your page — Here",
  robots: { index: false, follow: true },
};

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ oauth_error?: string; oauth_missing?: string }>;
}) {
  if (await getCurrentUser()) redirect("/dashboard");
  const q = await searchParams;
  return (
    <>
      <Navbar />
      <main id="main" className="wrap agent-main pb-28 text-center">
        <p className="eyebrow">START HERE</p>
        <h1>A place that’s yours.</h1>
        <p className="lead">
          Sign in to create and manage your personal page.
        </p>
        <LoginActionPanel
          xConfigured={!isPublicPreview() && isProviderConfigured("x")}
          githubConfigured={!isPublicPreview() && isProviderConfigured("github")}
          oauthError={q.oauth_error}
          oauthMissingProvider={q.oauth_missing}
          enableDevAuth={
            !isPublicPreview() &&
            process.env.NODE_ENV !== "production" &&
            process.env.ENABLE_DEV_AUTH === "true"
          }
        />
      </main>
      <HereFooter />
    </>
  );
}
