"use client";

import { useEffect, useRef } from "react";

type CraftRevealProps = {
  /** Image shown normally (the ball being made). */
  baseSrc: string;
  /** Image revealed under the cursor (the finished ball). Must be pixel-aligned with baseSrc. */
  revealSrc: string;
  width: number;
  height: number;
  alt: string;
  /** Lens radius as a fraction of the stage width. */
  radius?: number;
  /** Where the idle animation circles, as fractions of width/height (the ball's centre). */
  focus?: { x: number; y: number; spread: number };
  className?: string;
  priority?: boolean;
};

type TrailPoint = { x: number; y: number; r: number };

/**
 * Fluid cursor reveal, in the style of the Lando Norris site.
 *
 * The base image is a normal <img>. A <canvas> on top paints the reveal image only inside a
 * "blob" made of the cursor's recent positions: every frame the newest point is added at full size,
 * older points shrink, and each point is drawn as a slightly wobbling circle. Their union reads as a
 * liquid tail that follows the pointer and melts away. The pointer is eased with lerp inside one
 * requestAnimationFrame loop. The loop sleeps when nothing is moving or the stage is off-screen.
 *
 * Touch screens get a slow automatic sweep (and the lens follows a finger while dragging).
 * prefers-reduced-motion gets a still, half-revealed picture.
 */
export function CraftReveal({ baseSrc, revealSrc, width, height, alt, radius = 0.13, focus = { x: 0.5, y: 0.47, spread: 0.17 }, className = "", priority = false }: CraftRevealProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const dot = dotRef.current;
    const ctx = canvas?.getContext("2d");
    if (!stage || !canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touchOnly = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    const reveal = new Image();
    reveal.decoding = "async";
    reveal.src = revealSrc;

    let w = 0, h = 0, dpr = 1;
    let fill = "#f2f0ea";
    let trail: TrailPoint[] = [];
    let pointer = { x: 0, y: 0, active: false };
    let lens = { x: 0, y: 0, init: false };
    let headR = 0;
    let frame = 0;
    let onScreen = true;
    let userTookOver = false;
    let last = performance.now();

    const readFill = () => {
      const value = getComputedStyle(stage).getPropertyValue("--reveal-fill").trim();
      if (value) fill = value;
    };
    const resize = () => {
      const box = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.width; h = box.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      readFill();
      wake();
    };

    // Organic blob: a circle whose radius wobbles with angle and time.
    const blob = (cx: number, cy: number, r: number, t: number, seed: number) => {
      const steps = 30;
      ctx.moveTo(cx + r, cy);
      for (let i = 1; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const k = 1 + 0.07 * Math.sin(3 * a + t * 1.6 + seed) + 0.045 * Math.sin(5 * a - t * 1.1 + seed * 2.3);
        ctx.lineTo(cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k);
      }
    };

    const idleTarget = (t: number) => ({
      x: w * (focus.x + focus.spread * Math.sin(t / 1900)),
      y: h * (focus.y + focus.spread * 0.75 * Math.sin(t / 1300 + 0.8)),
    });

    const draw = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!reveal.complete || !reveal.naturalWidth) return;
      if (!trail.length && headR < 0.5) return;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#000";
      ctx.beginPath();
      trail.forEach((p, i) => blob(p.x, p.y, p.r, t / 1000, i * 0.37));
      if (headR > 0.5) blob(lens.x, lens.y, headR, t / 1000, 9.1);
      ctx.fill("nonzero");
      // join consecutive trail points with round-capped strokes so the tail stays one fluid shape
      ctx.strokeStyle = "#000";
      ctx.lineCap = "round";
      const pts = headR > 0.5 ? [...trail, { x: lens.x, y: lens.y, r: headR }] : trail;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        ctx.lineWidth = Math.min(a.r, b.r) * 1.9;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      // keep only the blob, then paint page colour + finished ball inside it
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-atop";
      ctx.drawImage(reveal, 0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    };

    const tick = (t: number) => {
      frame = 0;
      const dt = Math.min(64, t - last) / 16.67; last = t;
      const R = Math.max(48, w * radius);
      const autoplay = !userTookOver && !pointer.active;
      const target = pointer.active ? pointer : autoplay ? idleTarget(t) : null;

      if (target) {
        if (!lens.init) { lens = { x: target.x, y: target.y, init: true }; }
        const prev = { x: lens.x, y: lens.y };
        const ease = 1 - Math.pow(1 - 0.18, dt);
        lens.x += (target.x - lens.x) * ease;
        lens.y += (target.y - lens.y) * ease;
        headR += (R - headR) * (1 - Math.pow(1 - 0.12, dt));
        // leave a trail behind the lens, filling gaps when it moves fast
        const dist = Math.hypot(lens.x - prev.x, lens.y - prev.y);
        const steps = Math.min(16, Math.ceil(dist / (R * 0.18)));
        for (let i = 1; i <= steps; i++) {
          trail.push({ x: prev.x + (lens.x - prev.x) * (i / steps), y: prev.y + (lens.y - prev.y) * (i / steps), r: headR * 0.92 });
        }
      } else {
        headR *= Math.pow(0.86, dt);
      }
      const shrink = Math.pow(0.925, dt);
      trail = trail.map((p) => ({ ...p, r: p.r * shrink })).filter((p) => p.r > R * 0.22).slice(-90);

      draw(t);
      const busy = Boolean(target) || trail.length > 0 || headR > 0.5;
      if (busy && onScreen) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (reduceMotion) { drawStill(); return; }
      if (!frame && onScreen) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };

    const drawStill = () => {
      if (!reveal.complete || !reveal.naturalWidth) return;
      lens = { x: w * (focus.x + focus.spread * 0.5), y: h * focus.y, init: true };
      headR = Math.max(48, w * radius * 1.35);
      trail = [];
      draw(0);
    };

    const toLocal = (event: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const move = (event: PointerEvent) => {
      if (reduceMotion) return;
      if (event.pointerType !== "mouse" && event.type === "pointermove" && event.buttons === 0) return;
      pointer = { ...toLocal(event), active: true };
      userTookOver = true;
      if (dot && event.pointerType === "mouse") {
        dot.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
        dot.classList.add("is-on");
      }
      wake();
    };
    const leave = () => {
      pointer.active = false;
      dot?.classList.remove("is-on");
      // touch screens go back to the automatic sweep after a moment
      if (touchOnly) window.setTimeout(() => { if (!pointer.active) { userTookOver = false; wake(); } }, 1200);
      wake();
    };

    reveal.onload = () => (reduceMotion ? drawStill() : wake());
    const sizes = new ResizeObserver(resize);
    sizes.observe(stage);
    const visible = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; if (onScreen) wake(); });
    visible.observe(stage);
    const themeWatch = new MutationObserver(() => { readFill(); wake(); });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    stage.addEventListener("pointermove", move, { passive: true });
    stage.addEventListener("pointerdown", move, { passive: true });
    stage.addEventListener("pointerleave", leave);
    const up = (event: PointerEvent) => { if (event.pointerType !== "mouse") leave(); };
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", leave);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect(); visible.disconnect(); themeWatch.disconnect();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", move);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointerup", up);
      stage.removeEventListener("pointercancel", leave);
      reveal.onload = null;
    };
  }, [revealSrc, radius, focus.x, focus.y, focus.spread]);

  return (
    <div ref={stageRef} className={`craft-reveal ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
      {/* Plain <img>: the canvas needs the exact same box, and both files are already optimised WebP. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={baseSrc} width={width} height={height} alt={alt} draggable={false} fetchPriority={priority ? "high" : "auto"} decoding="async" />
      <canvas ref={canvasRef} aria-hidden="true" />
      <span ref={dotRef} className="craft-cursor" aria-hidden="true" />
    </div>
  );
}
