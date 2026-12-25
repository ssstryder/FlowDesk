import type { ReactNode } from "react";
import { AmbientBackground } from "@/components/ui/AmbientBackground";

export function PageHeader({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <header className="relative isolate border-b border-line pt-36 pb-14 lg:pt-44 lg:pb-20">
      <AmbientBackground variant="quiet" />
      <div className="wrap">
        <h1 className="h2 max-w-[16ch]">{title}</h1>
        {intro && <p className="lede mt-5 max-w-[58ch]">{intro}</p>}
        {children}
      </div>
    </header>
  );
}
