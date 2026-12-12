import { Building2, Cpu, ShieldCheck } from "lucide-react";
import { HOME_LAYER } from "@/lib/home-copy";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";

export function LayerComparison() {
  return (
    <section id="layer" className="section wrap layer">
      <Reveal>
        <div className="section-heading">
          <p className="eyebrow">{HOME_LAYER.eyebrow}</p>
          <h2>
            {HOME_LAYER.titleLines[0]}
            <br />
            {HOME_LAYER.titleLines[1]}
          </h2>
        </div>
      </Reveal>

      <div className="layer-grid">
        {HOME_LAYER.columns.map((c, idx) => {
          const Icon = idx === 0 ? Building2 : idx === 1 ? Cpu : ShieldCheck;
          return (
            <Reveal key={c.tag} delay={idx * 90}>
              <SpotlightCard
                as="article"
                tilt
                variant={c.here ? "dark" : "light"}
                className={
                  c.here ? "layer-card is-here h-full" : "layer-card h-full"
                }
              >
                {c.here && (
                  <>
                    <img
                      src="/images/creative/obsidian-prism.jpg"
                      alt=""
                      aria-hidden="true"
                      className="obsidian-art-bg"
                    />
                    <div className="obsidian-art-scrim" aria-hidden="true" />
                  </>
                )}
                <div className="layer-card-top">
                  <span className="feature-number">{c.tag}</span>
                  <span className="layer-icon-chip" aria-hidden="true">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <h3>{c.question}</h3>
                <p>{c.body}</p>
                {c.here && (
                  <div className="layer-here-foot">
                    <span className="hero-live-dot" aria-hidden="true" />
                    <span>OWNER-CONTROLLED · EVIDENCE-GRADED</span>
                  </div>
                )}
              </SpotlightCard>
            </Reveal>
          );
        })}
      </div>

      <Reveal delay={120}>
        <p className="layer-statement">
          <span className="muted">{HOME_LAYER.statementMuted}</span>
          <em className="layer-statement-em">{HOME_LAYER.statement}</em>
        </p>
      </Reveal>
    </section>
  );
}
