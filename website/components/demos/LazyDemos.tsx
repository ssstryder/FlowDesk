"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

const Loading = ({ height }: { height: string }) => (
  <div className={`grid place-items-center rounded-win border border-line bg-surface ${height}`}>
    <Image src="/brand/logo.webp" alt="" width={56} height={56} sizes="56px" className="animate-pulse" />
  </div>
);
/** Holds the space and fetches the code only when the visitor is about to arrive. */
function WhenNear({ height, children }: { height: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "700px 0px" });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref}>{near ? children : <Loading height={height} />}</div>;
}
const DEMO_H = "min-h-[1000px] sm:min-h-[760px] lg:min-h-[560px]";
const RULES_H = "min-h-[860px] lg:min-h-[520px]";
const HISTORY_H = "min-h-[720px] lg:min-h-[440px]";
const Demo = dynamic(() => import("./InteractiveDemo"), { ssr: false, loading: () => <Loading height={DEMO_H} /> });
const Rules = dynamic(() => import("./RuleBuilder"), { ssr: false, loading: () => <Loading height={RULES_H} /> });
const History = dynamic(() => import("./HistoryDemo"), { ssr: false, loading: () => <Loading height={HISTORY_H} /> });

export const LazyInteractiveDemo = () => (
  <WhenNear height={DEMO_H}>
    <Demo />
  </WhenNear>
);
export const LazyRuleBuilder = () => (
  <WhenNear height={RULES_H}>
    <Rules />
  </WhenNear>
);
export const LazyHistoryDemo = () => (
  <WhenNear height={HISTORY_H}>
    <History />
  </WhenNear>
);
