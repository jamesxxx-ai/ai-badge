import { HOME_TRAJECTORY } from "@/lib/home-copy";

export function Trajectory() {
  return (
    <section id="trajectory" className="section wrap">
      <div className="section-heading">
        <p className="eyebrow">{HOME_TRAJECTORY.eyebrow}</p>
        <h2>
          {HOME_TRAJECTORY.titleLines[0]}
          <br />
          {HOME_TRAJECTORY.titleLines[1]}
        </h2>
      </div>
      <div className="traj-grid">
        {HOME_TRAJECTORY.stages.map((s) => (
          <article key={s.when} className="traj-col">
            <div className="traj-head">
              <span className="feature-number">{s.when}</span>
              <span className={"status " + (s.status === "LIVE NOW" ? "live" : s.status === "NEXT" ? "next" : "roadmap")}>{s.status}</span>
            </div>
            <h3>{s.title}</h3>
            <p>{s.body}</p>
            <ul>
              {s.points.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p className="fine traj-note">{HOME_TRAJECTORY.note}</p>
    </section>
  );
}
