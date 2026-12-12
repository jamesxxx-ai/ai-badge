"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Move3d,
  Pause,
  Play,
} from "lucide-react";
import { HOME_HERO } from "@/lib/home-copy";
import type { Pose } from "./link-scene";

const timelineEnd = 4.35;
const story = [
  {
    name: "Discover",
    title: "Start with a need.",
    copy: "Looking for someone who builds MCP tools? Your agent can search the people who chose to be found.",
    action: "Explore people search",
    url: "/docs/people",
    hint: "GET /api/v1/people?skill=mcp",
  },
  {
    name: "Verify",
    title: "See the evidence.",
    copy: "Check the source of each claim. Alex’s example shows four MCP connections. His GitHub details are self-reported.",
    action: "Read the profile JSON",
    url: "/api/v1/u/alexchen/profile.json",
    hint: "get_profile · @alexchen",
  },
  {
    name: "Read",
    title: "Take a skill with you.",
    copy: "Read Alex’s Research Brief and inspect its instructions before you use it. The author supplied this skill. It hasn’t been run by Here.",
    action: "Inspect the skill",
    url: "/u/alexchen#creations",
    hint: "get_tool_content · Research Brief",
  },
  {
    name: "Connect",
    title: "You make the call.",
    copy: "Review what someone offers, their availability and how to reach them. You decide whether to get in touch.",
    action: "See example services",
    url: "/u/alexchen#services",
    hint: "Alex Chen · MCP integration review",
  },
];
const clamp = (n: number) => Math.min(1, Math.max(0, n));
type Scene = ReturnType<typeof import("./link-scene").createLinkScene>;

export function LiveHandshakeStage({
  claimHref,
  member,
  hasDemo,
}: {
  claimHref: string;
  member: boolean;
  hasDemo: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const pose = useRef<Pose>({
    progress: 0,
    angle: 0,
    pitch: 0,
    focusX: 0,
    focusY: 0,
    view: 0,
    paused: false,
    reduced: false,
  });
  const drag = useRef<{
    x: number;
    y: number;
    angle: number;
    pitch: number;
    id: number;
    moved: boolean;
  } | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [view, setView] = useState(0);
  const [step, setStep] = useState(-1);
  const [simple, setSimple] = useState(false);
  const [manual, setManual] = useState(0);
  const chapter = simple ? manual : Math.max(step, 0);
  const current = story[chapter];

  useEffect(() => {
    const el = root.current!,
      surface = canvas.current!,
      model = pose.current;
    let disposed = false,
      frame = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const compact = matchMedia("(max-width: 760px), (max-height: 610px)");
    const sync = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const basic = reduced.matches || compact.matches;
      const p = basic
        ? 0
        : clamp(-rect.top / Math.max(1, rect.height - innerHeight)) *
          timelineEnd;
      model.progress =
        compact.matches && !model.reduced && !model.paused
          ? clamp(-rect.top / innerHeight) * 1.2
          : p;
      const mix = clamp((p - 0.1) / 0.65);
      const blend = mix * mix * (3 - 2 * mix);
      el.style.setProperty("--mix", String(blend));
      el.style.setProperty("--depart", String(clamp(blend * 3.5)));
      el.style.setProperty("--arrive", String(clamp((blend - 0.79) * 4.8)));
      el.style.setProperty("--arc", String(Math.sin(blend * Math.PI)));
      el.style.setProperty("--read", String(clamp((p - 0.65) / 3.45)));
      setStep(p < 0.43 ? -1 : Math.min(3, Math.floor(p - 0.5)));
      scene.current?.request();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    const mode = () => {
      model.reduced = reduced.matches;
      setSimple(reduced.matches || compact.matches);
      schedule();
    };
    const hover = (e: PointerEvent) => {
      if (
        model.reduced ||
        model.paused ||
        e.pointerType !== "mouse" ||
        drag.current
      )
        return;
      model.focusX = e.clientX / innerWidth - 0.5;
      model.focusY = e.clientY / innerHeight - 0.5;
    };
    // An expanding twin ring marks the precise point of contact without catching input.
    const ripple = (event: PointerEvent) => {
      if (
        model.reduced ||
        model.paused ||
        !event.isPrimary ||
        event.button !== 0
      )
        return;
      const wave = document.createElement("span");
      wave.className = "kin-wave";
      wave.setAttribute("aria-hidden", "true");
      wave.style.left = event.clientX + "px";
      wave.style.top = event.clientY + "px";
      document.body.appendChild(wave);
      const animation = wave.animate(
        [
          { transform: "scale(.06)", opacity: 1 },
          { transform: "scale(1)", opacity: 0 },
        ],
        { duration: 580, easing: "cubic-bezier(.12,.68,.34,1)" },
      );
      animation.oncancel = animation.onfinish = () => wave.remove();
    };
    document.addEventListener("pointerdown", ripple, { passive: true });
    function fallback() {
      setReady(false);
    }
    surface.addEventListener("webglcontextlost", fallback);
    reduced.addEventListener("change", mode);
    compact.addEventListener("change", mode);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pointermove", hover, { passive: true });
    mode();
    import("./link-scene")
      .then(({ createLinkScene }) => {
        if (
          disposed ||
          !surface.getContext("webgl2", {
            alpha: true,
            antialias: true,
            powerPreference: "low-power",
          })
        )
          return;
        scene.current = createLinkScene(surface, model);
        setReady(true);
      })
      .catch(() => {
        if (!disposed) fallback();
      });
    return () => {
      disposed = true;
      document.removeEventListener("pointerdown", ripple);
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", mode);
      compact.removeEventListener("change", mode);
      surface.removeEventListener("webglcontextlost", fallback);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", hover);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  function turn(delta: number) {
    const model = pose.current;
    model.angle = 0;
    model.pitch = 0;
    model.view += delta;
    setView(((model.view % 3) + 3) % 3);
    scene.current?.request();
  }
  function select(i: number) {
    const el = root.current!;
    if (simple) {
      setManual(i);
      if (el.getBoundingClientRect().top >= -30)
        el.querySelector(".kin-story")?.scrollIntoView({
          behavior: pose.current.reduced ? "instant" : "smooth",
          block: "center",
        });
      return;
    }
    const rect = el.getBoundingClientRect();
    window.scrollTo({
      top:
        scrollY +
        rect.top +
        ((rect.height - innerHeight) * (1 + i)) / timelineEnd,
      behavior: "smooth",
    });
  }
  const intro = simple || step < 0;
  return (
    <section
      ref={root}
      className="kin"
      data-night={!intro}
      aria-label="Here introduction"
    >
      <div className="kin-pin">
        <div className="kin-frame">
          <div className="kin-copy" inert={!intro}>
            <p className="kin-brow">
              <i />
              {HOME_HERO.eyebrow}
            </p>
            <h1>
              {HOME_HERO.titleLines[0]}
              <br />
              Right <em>Here.</em>
            </h1>
            <p className="kin-lead">{HOME_HERO.lead}</p>
            <div className="kin-actions">
              <Link className="kin-primary" href={claimHref}>
                {member ? HOME_HERO.primary.member : HOME_HERO.primary.guest}
                <ArrowUpRight size={18} />
              </Link>
              {hasDemo && (
                <Link className="kin-demo" href="/u/alexchen">
                  See a live example
                  <ArrowRight size={17} />
                </Link>
              )}
            </div>
          </div>

          <div className="kin-object" data-ready={ready} data-still={paused}>
            <svg
              className="kin-orbits"
              viewBox="-300 -300 600 600"
              fill="none"
              aria-hidden="true"
            >
              <g transform="rotate(-31)">
                <ellipse rx="289" ry="134" />
                <ellipse rx="260" ry="242" strokeDasharray="1 7" />
                <circle cx="-289" cy="0" r="3" />
                <circle cx="240" cy="74" r="3" />
              </g>
            </svg>
            <div className="kin-shadow" />
            {!ready && (
              <img
                src="/images/creative/hero-portal.jpg"
                alt=""
                className="kin-placeholder"
                style={{ transform: "rotate(" + view * 120 + "deg)" }}
              />
            )}
            <canvas
              ref={canvas}
              role="button"
              tabIndex={ready ? 0 : -1}
              aria-label="Linked rings. Drag to rotate, click or press Enter for another angle."
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  x: e.clientX,
                  y: e.clientY,
                  id: e.pointerId,
                  angle: pose.current.angle,
                  pitch: pose.current.pitch,
                  moved: false,
                };
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || d.id !== e.pointerId) return;
                const dx = e.clientX - d.x,
                  dy = e.clientY - d.y;
                if (Math.hypot(dx, dy) > 5) d.moved = true;
                if (!d.moved) return;
                pose.current.angle = d.angle + dx * 0.009;
                pose.current.pitch = d.pitch + dy * 0.009;
                scene.current?.request();
              }}
              onPointerUp={(e) => {
                const d = drag.current;
                if (d?.id !== e.pointerId) return;
                drag.current = null;
                if (!d.moved) turn(1);
              }}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
              onKeyDown={(e) => {
                if (["Enter", " ", "ArrowLeft", "ArrowRight"].includes(e.key)) {
                  e.preventDefault();
                  turn(e.key === "ArrowLeft" ? -1 : 1);
                }
              }}
            />
          </div>

          <div className="kin-foot" inert={!intro}>
            <button onClick={() => select(0)} className="kin-scroll">
              <span>
                <ArrowDown size={16} />
              </span>
              Scroll to explore
            </button>
            <div className="kin-ctrl">
              {ready && (
                <span className="kin-hint">
                  <Move3d size={17} />
                  Drag to rotate
                </span>
              )}
              <button aria-label="Previous angle" onClick={() => turn(-1)}>
                <ArrowLeft size={17} />
              </button>
              <output aria-live="polite">
                0{view + 1}
                <span> / 03</span>
              </output>
              <button aria-label="Next angle" onClick={() => turn(1)}>
                <ArrowRight size={17} />
              </button>
              {ready && (
                <button
                  className="kin-pause"
                  aria-label={paused ? "Resume motion" : "Pause motion"}
                  onClick={() => {
                    pose.current.paused = !paused;
                    setPaused(!paused);
                    scene.current?.request();
                  }}
                >
                  {paused ? <Play size={15} /> : <Pause size={15} />}
                </button>
              )}
            </div>
          </div>

          <div className="kin-story" inert={!simple && intro}>
            <p className="kin-brow">
              <i />
              How it works <span>/</span> 0{chapter + 1} of 04
            </p>
            <div className="kin-tabs" role="group" aria-label="How Here works">
              {story.map(({ name }, i) => (
                <button
                  key={name}
                  aria-pressed={chapter === i}
                  onClick={() => select(i)}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="kin-text" key={chapter}>
              <h2>{current.title}</h2>
              <p>{current.copy}</p>
              <code>{current.hint}</code>
              <Link href={current.url}>
                {current.action}
                <ArrowUpRight size={17} />
              </Link>
            </div>
            <a href="#read" className="kin-skip">
              Go to the two views <ArrowDown size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
