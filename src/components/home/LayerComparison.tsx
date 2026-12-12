import { HOME_LAYER } from "@/lib/home-copy";

export function LayerComparison() {
  return (
    <section id="layer" className="section wrap layer">
      <div className="section-heading">
        <p className="eyebrow">{HOME_LAYER.eyebrow}</p>
        <h2>
          {HOME_LAYER.titleLines[0]}
          <br />
          {HOME_LAYER.titleLines[1]}
        </h2>
      </div>
      <div className="layer-grid">
        {HOME_LAYER.columns.map((c) => (
          <article key={c.tag} className={c.here ? "layer-card is-here" : "layer-card"}>
            <span className="feature-number">{c.tag}</span>
            <h3>{c.question}</h3>
            <p>{c.body}</p>
          </article>
        ))}
      </div>
      <p className="layer-statement">
        <span className="muted">{HOME_LAYER.statementMuted}</span>
        {HOME_LAYER.statement}
      </p>
    </section>
  );
}
