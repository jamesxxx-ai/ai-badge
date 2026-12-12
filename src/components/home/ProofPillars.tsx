import { Compass, ShieldCheck, SlidersHorizontal, Terminal } from "lucide-react";
import { HOME_PILLARS } from "@/lib/home-copy";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";

const PILLAR_ICONS = [ShieldCheck, SlidersHorizontal, Terminal, Compass];

export function ProofPillars() {
  return (
    <section id="proof" className="section wrap">
      <Reveal>
        <div className="section-heading">
          <p className="eyebrow">{HOME_PILLARS.eyebrow}</p>
          <h2>
            {HOME_PILLARS.titleLines[0]}
            <br />
            {HOME_PILLARS.titleLines[1]}
          </h2>
        </div>
      </Reveal>

      <div className="pillar-grid">
        {HOME_PILLARS.items.map((p, idx) => {
          const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
          return (
            <Reveal key={p.n} delay={idx * 75}>
              <SpotlightCard as="article" tilt className="pillar h-full">
                <div className="pillar-head">
                  <span className="feature-number">
                    {p.n} / {p.tag}
                  </span>
                  <span className="pillar-icon" aria-hidden="true">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
                <span
                  className={
                    p.status === "LIVE NOW" ? "status live" : "status live-next"
                  }
                >
                  <span className="status-dot" aria-hidden="true" />
                  <span>{p.status}</span>
                </span>
              </SpotlightCard>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
