"use client";

import React, { useEffect, useRef, useState } from "react";

export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(1, Math.max(0, window.scrollY / total)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="scroll-progress-track" aria-hidden="true">
      <div
        className="scroll-progress-bar"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
  className = "",
  immediate = false,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(immediate);

  useEffect(() => {
    if (immediate) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  return (
    <div
      ref={ref}
      className={`here-reveal ${visible ? "is-visible" : ""} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

export function SpotlightCard({
  children,
  variant = "light",
  as = "div",
  tilt = false,
  className = "",
  id,
}: {
  children: React.ReactNode;
  variant?: "light" | "dark";
  as?: "div" | "article" | "section";
  tilt?: boolean;
  className?: string;
  id?: string;
}) {
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--mx", `${x}px`);
    e.currentTarget.style.setProperty("--my", `${y}px`);
    if (tilt && rect.width > 0 && rect.height > 0) {
      const rx = ((y / rect.height - 0.5) * -5).toFixed(2);
      const ry = ((x / rect.width - 0.5) * 5).toFixed(2);
      e.currentTarget.style.setProperty("--rx", `${rx}deg`);
      e.currentTarget.style.setProperty("--ry", `${ry}deg`);
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    if (tilt) {
      e.currentTarget.style.setProperty("--rx", "0deg");
      e.currentTarget.style.setProperty("--ry", "0deg");
    }
  };

  const Tag = as;
  const variantClass =
    variant === "dark" ? "spotlight-card spotlight-dark" : "spotlight-card";
  const tiltClass = tilt ? "spotlight-tilt" : "";

  return (
    <Tag
      id={id}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`${variantClass} ${tiltClass} ${className}`}
    >
      {children}
    </Tag>
  );
}

export function HeroConstellation() {
  return (
    <div className="hero-atmosphere" aria-hidden="true">
      <div className="hero-grid-mask" />
      <div className="hero-aura-emerald" />
      <div className="hero-aura-warm" />
      <svg className="hero-constellation" viewBox="0 0 1440 720" fill="none">
        <defs>
          <radialGradient id="orbit-fade" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="rgba(17,21,19,0.22)" />
            <stop offset="65%" stopColor="rgba(17,21,19,0.08)" />
            <stop offset="100%" stopColor="rgba(17,21,19,0)" />
          </radialGradient>
        </defs>
        <g stroke="url(#orbit-fade)" strokeWidth="1">
          <ellipse cx="720" cy="310" rx="260" ry="155" />
          <ellipse
            cx="720"
            cy="310"
            rx="410"
            ry="240"
            strokeDasharray="4 8"
          />
          <ellipse cx="720" cy="310" rx="575" ry="335" />
          <ellipse
            cx="720"
            cy="310"
            rx="750"
            ry="430"
            strokeDasharray="2 10"
          />
        </g>

        <g className="orbit-spinner orbit-spinner-slow">
          <circle cx="980" cy="310" r="4.5" fill="#10b981" opacity="0.85" />
          <circle cx="980" cy="310" r="11" fill="#10b981" opacity="0.16" />
          <circle cx="460" cy="310" r="3" fill="#111513" opacity="0.35" />
        </g>

        <g className="orbit-spinner orbit-spinner-reverse">
          <circle cx="720" cy="70" r="4" fill="#166534" opacity="0.7" />
          <circle cx="720" cy="70" r="10" fill="#10b981" opacity="0.14" />
          <circle cx="1130" cy="310" r="3.5" fill="#8f6b32" opacity="0.55" />
        </g>

        <g className="orbit-spinner orbit-spinner-outer">
          <circle cx="1295" cy="310" r="3.5" fill="#10b981" opacity="0.6" />
          <circle cx="145" cy="310" r="3" fill="#111513" opacity="0.28" />
        </g>
      </svg>
    </div>
  );
}
