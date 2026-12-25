"use client";
import { useEffect, useRef } from "react";
import { FileSheet } from "@/components/product/FileIcon";
import { flowPoint, type FlowShape } from "@/lib/flow";

const SHAPES: Record<"hero" | "heroNarrow" | "final", FlowShape> = {
  hero: { from: 0.8, to: 0.52, spread: 0.5, chaos: 0.42, start: 0.1, end: 0.47 },
  heroNarrow: { from: 0.42, to: 0.5, spread: 0.62, chaos: 0.75, start: 0, end: 0.72 },
  final: { from: 0.55, to: 0.5, spread: 0.2, chaos: 0.95, start: 0.05, end: 0.5 },
};
const STEPS = 72;

/** Files that ride the strands: tangled and tilted at first, level by the time they reach the window. */
const RIDERS = [
  { name: "invoice_2026.pdf", v: 0.16, offset: 0.02, spin: -24 },
  { name: "IMG_4821.png", v: 0.82, offset: 0.2, spin: 19 },
  { name: "video_final.mov", v: 0.42, offset: 0.38, spin: 31 },
  { name: "archive.zip", v: 0.66, offset: 0.56, spin: -16 },
  { name: "report.docx", v: 0.3, offset: 0.74, spin: 22 },
  { name: "installer.dmg", v: 0.92, offset: 0.89, spin: -28 },
];

/**
 * The FlowDesk signature. Drawn on a canvas only while visible, capped at 30 frames a second,
 * and as a single still frame when the visitor prefers reduced motion.
 */
export function FlowField({ variant, riders = false, className }: { variant: "hero" | "final"; riders?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const files = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, raf = 0, last = 0, visible = false;
    let time = 14;
    let stroke: CanvasGradient | string = "#8b5cf6";
    let narrow = false;

    const paint = () => {
      const shape = SHAPES[variant === "hero" && narrow ? "heroNarrow" : variant];
      const count = narrow ? 26 : 46;
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      for (let i = 0; i < count; i++) {
        const v = i / (count - 1);
        ctx.globalAlpha = 0.16 + 0.42 * Math.pow(Math.abs(Math.sin(i * 2.4)), 2);
        ctx.beginPath();
        for (let s = 0; s <= STEPS; s++) {
          const p = flowPoint(shape, v, s / STEPS, time);
          if (s) ctx.lineTo(p.x * width, p.y * height);
          else ctx.moveTo(p.x * width, p.y * height);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Riders vanish into the window, which starts just after the strands are parallel.
      const reach = shape.end + (narrow ? 0.12 : 0.02);
      RIDERS.forEach((r, i) => {
        const node = files.current[i];
        if (!node) return;
        const progress = (time * 0.035 + r.offset) % 1;
        const p = flowPoint(shape, r.v, progress * reach, time);
        const fade = Math.min(1, progress / 0.12, (1 - progress) / 0.1);
        node.style.transform = `translate3d(${p.x * width}px, ${p.y * height}px, 0) translate(-50%, -50%) rotate(${r.spin * (1 - p.order)}deg) scale(${1 - p.order * 0.35})`;
        node.style.opacity = String(Math.max(0, fade));
      });
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 32) return;
      time += Math.min(0.06, last ? (now - last) / 1000 : 0);
      last = now;
      paint();
    };
    const update = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (visible && !still.matches && !document.hidden) raf = requestAnimationFrame(loop);
      else if (width) paint();
    };
    const restyle = () => {
      const light = document.documentElement.dataset.theme === "light";
      const g = ctx.createLinearGradient(0, 0, width, 0);
      const stops = light ? ["#8a63f0", "#5b5fe6", "#0a8fd0"] : ["#a27bff", "#7480ff", "#4cc6fb"];
      const end = SHAPES[variant].end;
      g.addColorStop(0, `${stops[0]}00`);
      g.addColorStop(0.06, stops[0]!);
      g.addColorStop(end * 0.8, stops[1]!);
      g.addColorStop(Math.min(0.92, end + 0.25), stops[2]!);
      g.addColorStop(1, `${stops[2]}00`);
      stroke = g;
    };
    const resize = () => {
      ({ width, height } = el.getBoundingClientRect());
      const dpr = Math.min(devicePixelRatio || 1, 2);
      narrow = width < 700;
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      restyle();
      paint();
    };
    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver((entries) => {
      visible = Boolean(entries.at(-1)?.isIntersecting);
      update();
    });
    const theme = new MutationObserver(() => {
      restyle();
      paint();
    });
    ro.observe(el);
    io.observe(el);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    document.addEventListener("visibilitychange", update);
    still.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", update);
      still.removeEventListener("change", update);
    };
  }, [variant]);

  return (
    <div ref={box} aria-hidden className={className}>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      {riders &&
        RIDERS.map((r, i) => (
          <div key={r.name} ref={(n) => void (files.current[i] = n)} className="absolute top-0 left-0 opacity-0 will-change-transform">
            <FileSheet name={r.name} size={46} />
          </div>
        ))}
    </div>
  );
}
