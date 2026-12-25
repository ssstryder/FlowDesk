import { useEffect, useRef, type ReactNode } from "react";

/** Cards that load the next page when the end comes near. */
export function InfiniteList({ loadMore, children }: { loadMore: () => void; children: ReactNode }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!end.current) return;
    const observer = new IntersectionObserver(([e]) => e?.isIntersecting && loadMore(), { rootMargin: "400px" });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [loadMore]);
  return (
    <div className="space-y-3">
      {children}
      <div ref={end} />
    </div>
  );
}
