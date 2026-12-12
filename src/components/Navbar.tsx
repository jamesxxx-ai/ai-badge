"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandWordmark } from "./BrandWordmark";

export function Navbar({
  currentUser,
  isAdmin = false,
}: {
  currentUser?: { username: string; displayName: string } | null;
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const profileHref = currentUser
    ? `/u/${currentUser.username}`
    : "/u/alexchen";
  const isProfileActive = pathname === profileHref;
  const isAgentsActive =
    pathname === "/for-agents" || pathname.startsWith("/docs");
  const isAdminActive = pathname === "/admin";

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not sign out. Please try again.");
      setSigningOut(false);
    }
  }

  return (
    <header className="nav-wrap">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <nav
        className={`nav ${scrolled ? "is-scrolled" : ""}`}
        aria-label="Main navigation"
      >
        <Link className="brand" href="/" aria-label="Here home">
          <BrandWordmark />
        </Link>

        <div className="nav-links">
          <Link
            href={profileHref}
            aria-current={isProfileActive ? "page" : undefined}
          >
            {currentUser ? "My page" : "Profile"}
          </Link>
          <Link
            href="/for-agents"
            aria-current={isAgentsActive ? "page" : undefined}
          >
            For agents
          </Link>
          <Link href="/#layer">About Here</Link>
        </div>

        <div className="nav-end">
          {!currentUser && pathname === "/" && (
            <details
              className="nav-mobile-menu kin-menu"
              onKeyDown={(e) => {
                if (e.key === "Escape") e.currentTarget.open = false;
              }}
            >
              <summary>Menu</summary>
              <div
                className="nav-mobile-sheet"
                onClick={(e) => {
                  const menu = e.currentTarget.closest("details");
                  if (menu) menu.open = false;
                }}
              >
                <Link href={profileHref}>Example profile</Link>
                <Link href="/for-agents">For agents</Link>
                <Link href="/#layer">About Here</Link>
                <Link href="/docs">Documentation</Link>
              </div>
            </details>
          )}
          {currentUser && (
            <>
              <div className="signed-links">
                {isAdmin && (
                  <Link
                    href="/admin"
                    aria-current={isAdminActive ? "page" : undefined}
                  >
                    Admin
                  </Link>
                )}
                <button type="button" onClick={logout} disabled={signingOut}>
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </div>

              <details className="nav-mobile-menu">
                <summary>Account</summary>
                <div className="nav-mobile-sheet">
                  <Link href={profileHref}>My page</Link>
                  <Link href="/for-agents">For agents</Link>
                  <Link href="/#layer">About Here</Link>
                  <Link href="/docs">Documentation</Link>
                  {isAdmin && <Link href="/admin">Admin</Link>}
                  <button type="button" onClick={logout} disabled={signingOut}>
                    <span>{signingOut ? "Signing out…" : "Sign out"}</span>
                    <span className="muted">@{currentUser.username}</span>
                  </button>
                </div>
              </details>
            </>
          )}
          <Link
            className="btn black nav-cta"
            href={currentUser ? "/dashboard" : "/login"}
          >
            {currentUser ? "Edit page" : "Create your page"}{" "}
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </nav>

      {error && (
        <p
          role="alert"
          className="mx-auto mt-2 w-fit rounded-lg border border-red-200 bg-white px-3 py-1.5 text-center text-xs text-red-700 shadow-sm"
        >
          {error}
        </p>
      )}
    </header>
  );
}
