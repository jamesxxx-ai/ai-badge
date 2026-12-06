import { summarizeVerification } from "@/lib/verification-summary";
import { ImageResponse } from "next/og";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";

export const runtime = "nodejs";
export const alt = "AI Badge Profile Share Card";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const LEVEL_HEX: Record<number, string> = {
  0: "#1e293b",
  1: "#064e3b",
  2: "#047857",
  3: "#10b981",
  4: "#6ee7b7",
};

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await loadPublicProfileByUsername(username);

  if (!data) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#090d16",
            color: "#f8fafc",
            fontSize: 48,
            fontWeight: 700,
          }}
        >
          AI Badge - Profile Not Found
        </div>
      ),
      size
    );
  }

  const verification = summarizeVerification(data);
  const litTools = data.toolsWall.lights.slice(0, 7);
  const totalStars = data.github?.totalStars ?? 0;
  const score = data.activity.visibleScore ? data.activity.scoreBreakdown.totalScore : "—";
  const streak = data.activity.currentStreak;
  const recentWeeks = data.activity.heatmap.weeks.slice(-26);
  const initials = data.user.displayName
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 2)
    .toUpperCase() || data.user.username.slice(0, 2).toUpperCase();

  const rawName = data.user.displayName;
  const safeName =
    rawName.length > 26 ? `${rawName.slice(0, 25)}...` : rawName;

  // Use initials so user-supplied avatar URLs never trigger server-side fetches.
  const canRenderAvatarImg = false;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#090d16",
          backgroundImage:
            "radial-gradient(circle at 88% 12%, rgba(16, 185, 129, 0.22), transparent 42%), radial-gradient(circle at 12% 88%, rgba(6, 182, 212, 0.18), transparent 45%)",
          padding: "48px 56px",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Row: User Identity + Activity Score Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
            {canRenderAvatarImg ? (
              <img
                src={data.user.avatarUrl!}
                width={92}
                height={92}
                style={{
                  width: "92px",
                  height: "92px",
                  borderRadius: "24px",
                  border: "3px solid rgba(255,255,255,0.2)",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div
                style={{
                  width: "92px",
                  height: "92px",
                  borderRadius: "24px",
                  background: "linear-gradient(135deg, #10b981, #06b6d4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "36px",
                  fontWeight: 800,
                  color: "#020617",
                  border: "3px solid rgba(255,255,255,0.18)",
                }}
              >
                {initials}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                }}
              >
                <span style={{ fontSize: "40px", fontWeight: 800, color: "#ffffff" }}>
                  {safeName}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "16px",
                  fontSize: "22px",
                  color: "#94a3b8",
                }}
              >
                <span>@{data.user.username}</span>
                <span>/</span>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    color: "#fbbf24",
                  }}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="#fbbf24"
                  >
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  <span>{totalStars.toLocaleString()} GitHub Stars</span>
                </div>
                <span>/</span>
                <span style={{ color: "#38bdf8" }}>{streak}d Active Streak</span>
              </div>
            </div>
          </div>

          {/* Score Pill */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px 28px",
              borderRadius: "24px",
              backgroundColor: "rgba(16, 185, 129, 0.14)",
              border: "2px solid rgba(52, 211, 153, 0.45)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: "4px",
              }}
            >
              <span
                style={{ fontSize: "48px", fontWeight: 900, color: "#6ee7b7" }}
              >
                {score}
              </span>
              <span style={{ fontSize: "20px", color: "#94a3b8" }}>/100</span>
            </div>
            <span style={{ fontSize: "15px", color: "#cbd5e1" }}>
              AI Activity Score · OAuth {verification.verifiedCount} · MCP {verification.mcpConnections}
            </span>
          </div>
        </div>

        {/* Middle Row: Lit AI Tools Wall */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            marginTop: "12px",
          }}
        >
          <span
            style={{
              fontSize: "16px",
              fontWeight: 700,
              letterSpacing: "1.5px",
              color: "#94a3b8",
            }}
          >
            {data.user.id === "public-demo" ? "DEMO AI TOOLKIT" : "VERIFIED & LIT AI TOOLS"} ({litTools.length})
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
            {litTools.length === 0 ? (
              <div
                style={{
                  display: "flex",
                  padding: "10px 20px",
                  borderRadius: "14px",
                  border: "1px dashed #334155",
                  color: "#64748b",
                  fontSize: "20px",
                }}
              >
                No public tools lit yet
              </div>
            ) : (
              litTools.map((t) => {
                const isVerified = t.tier !== "SELF_REPORTED";
                return (
                  <div
                    key={t.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px 20px",
                      borderRadius: "14px",
                      backgroundColor: isVerified
                        ? "rgba(6, 182, 212, 0.16)"
                        : "rgba(30, 41, 59, 0.6)",
                      border: isVerified
                        ? "2px solid rgba(34, 211, 238, 0.55)"
                        : "2px dashed #475569",
                      fontSize: "21px",
                      fontWeight: 700,
                      color: isVerified ? "#e0f2fe" : "#94a3b8",
                    }}
                  >
                    <span
                      style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "999px",
                        backgroundColor: isVerified ? "#22d3ee" : "#64748b",
                      }}
                    />
                    <span>{t.name}</span>
                    <span
                      style={{
                        fontSize: "13px",
                        fontWeight: 600,
                        color: isVerified ? "#67e8f9" : "#64748b",
                      }}
                    >
                      {isVerified ? "MCP" : "Self"}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Bottom Row: Thumbnail Heatmap + Brand Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            width: "100%",
            paddingTop: "20px",
            borderTop: "1px solid rgba(51, 65, 85, 0.7)",
          }}
        >
          {/* Mini 26-week Heatmap */}
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <span style={{ fontSize: "14px", color: "#94a3b8" }}>
              Combined AI & Open-Source Activity (Last 6 Months)
            </span>
            <div style={{ display: "flex", gap: "5px" }}>
              {recentWeeks.map((week, wIdx) => (
                <div
                  key={wIdx}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "5px",
                  }}
                >
                  {week.map((cell) => (
                    <div
                      key={cell.date}
                      style={{
                        width: "13px",
                        height: "13px",
                        borderRadius: "3px",
                        backgroundColor:
                          LEVEL_HEX[cell.combinedLevel] || "#1e293b",
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Brand Stamp */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: "4px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "26px",
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              <div
                style={{
                  width: "16px",
                  height: "16px",
                  borderRadius: "4px",
                  background: "linear-gradient(135deg, #34d399, #22d3ee)",
                  display: "flex",
                }}
              />
              <span>AI Badge</span>
            </div>
            <span style={{ fontSize: "15px", color: "#64748b" }}>
              {data.user.id === "public-demo" ? "SYNTHETIC DEMO · NOT VERIFIED" : "Verified AI Practitioner Wall"}
            </span>
          </div>
        </div>
      </div>
    ),
    size
  );
}
