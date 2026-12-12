import { HOME_PILLARS } from "@/lib/home-copy";

export function ProofPillars() {
  return (
    <section id="proof" className="section wrap">
      <div className="section-heading">
        <p className="eyebrow">{HOME_PILLARS.eyebrow}</p>
        <h2>
          {HOME_PILLARS.titleLines[0]}
          <br />
          {HOME_PILLARS.titleLines[1]}
        </h2>
      </div>
      <div className="pillar-grid">
        {HOME_PILLARS.items.map((p) => (
          <article key={p.n} className="pillar">
            <span className="feature-number">{p.n} / {p.tag}</span>
            <h3>{p.title}</h3>
            <p>{p.body}</p>
            <span className={p.status === "LIVE NOW" ? "status live" : "status live-next"}>{p.status}</span>
          </article>
        ))}
      </div>
    </section>
  );
}
