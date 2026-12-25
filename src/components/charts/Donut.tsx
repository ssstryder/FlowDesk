import { Pie, PieChart, ResponsiveContainer, Sector, type PieSectorShapeProps } from "recharts";

export interface Slice {
  id: string;
  label: string;
  value: number;
  color: string;
  text: string;
}
const Shape = (props: PieSectorShapeProps) => (
  <Sector {...props} fill={(props.payload as Slice | undefined)?.color ?? "var(--cat-8)"} stroke="none" />
);

/** The legend carries the values, so the ring is decorative for assistive technology. */
export function Donut({
  slices,
  center,
  caption,
  max = 6,
}: {
  slices: Slice[];
  center: string;
  caption: string;
  max?: number;
}) {
  return (
    <div className="flex h-full min-h-32 items-center gap-5">
      <div className="relative size-32 shrink-0" aria-hidden>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 128, height: 128 }}>
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="label"
              innerRadius="72%"
              outerRadius="100%"
              paddingAngle={slices.length > 1 ? 1.5 : 0}
              cornerRadius={2}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
              shape={Shape}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-md font-semibold tabular-nums">{center}</span>
          <span className="text-xs text-text2">{caption}</span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-1">
        {slices.slice(0, max).map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            <span className="size-2 shrink-0 rounded-[2px]" style={{ background: s.color }} />
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="text-text2 tabular-nums">{s.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
