import { HOME_TRAJECTORY } from "@/lib/home-copy";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";

export function Trajectory() {
  return (
    <section id="trajectory" className="section wrap">
      <Reveal>
        <div className="section-heading">
          <p className="eyebrow">{HOME_TRAJECTORY.eyebrow}</p>
          <h2>
            {HOME_TRAJECTORY.titleLines[0]}
            <br />
            {HOME_TRAJECTORY.titleLines[1]}
          </h2>
        </div>
      </Reveal>

      <div className="traj-grid">
        {HOME_TRAJECTORY.stages.map((s, idx) => {
          const statusClass =
            s.status === "LIVE NOW"
              ? "live"
              : s.status === "NEXT"
              ? "next"
              : "roadmap";
          const nodeClass =
            s.status === "LIVE NOW"
              ? "is-live"
              : s.status === "NEXT"
              ? "is-next"
              : "is-roadmap";
          return (
            <Reveal key={s.when} delay={idx * 90}>
              <SpotlightCard as="article" tilt className="traj-col h-full">
                <div className="traj-head">
                  <span className="traj-node-wrap">
                    <span
                      className={`traj-node ${nodeClass}`}
                      aria-hidden="true"
                    />
                    <span className="feature-number">{s.when}</span>
                  </span>
                  <span className={`status ${statusClass}`}>
                    <span className="status-dot" aria-hidden="true" />
                    <span>{s.status}</span>
                  </span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                <ul>
                  {s.points.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </SpotlightCard>
            </Reveal>
          );
        })}
      </div>

      <Reveal delay={120}>
        <p className="fine traj-note">{HOME_TRAJECTORY.note}</p>
      </Reveal>
    </section>
  );
}
