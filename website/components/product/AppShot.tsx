import clsx from "clsx";
import Image from "next/image";
import { TrafficLights } from "./MacWindow";

export type ShotName = "dashboard" | "organizer" | "storage" | "duplicates" | "automation" | "history";

/** A capture of the real app, in the visitor's language and theme, inside its macOS window. */
export function AppShot({
  name,
  locale,
  alt,
  sizes,
  hero,
  className,
}: {
  name: ShotName;
  locale: string;
  alt: string;
  sizes: string;
  hero?: boolean;
  className?: string;
}) {
  return (
    <div className={clsx("relative overflow-hidden rounded-win border border-line2 bg-surface shadow-lift [container-type:inline-size]", className)}>
      {(["dark", "light"] as const).map((theme) => (
        <Image
          key={theme}
          src={`/screenshots/${name}-${theme}-${locale}.webp`}
          alt={alt}
          width={2480}
          height={1600}
          sizes={sizes}
          quality={85}
          // Both themes are in the markup; "lazy" makes the browser fetch only the visible one.
          fetchPriority={hero && theme === "dark" ? "high" : undefined}
          className={clsx("block h-auto w-full", theme === "dark" ? "only-dark" : "only-light")}
        />
      ))}
      {/* Same position the app reserves for them: 18pt from the left on a 1240pt window. */}
      <span className="absolute top-[1.3cqw] left-[1.45cqw] flex gap-[0.65cqw]" aria-hidden>
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
          <span key={c} className="size-[0.97cqw] rounded-full" style={{ background: c }} />
        ))}
      </span>
    </div>
  );
}
export { TrafficLights };
