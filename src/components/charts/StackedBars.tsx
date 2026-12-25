import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useFormat } from "@/hooks/useFormat";

export interface Series {
  key: string;
  label: string;
  color: string;
}
interface Props {
  data: object[];
  xKey: string;
  formatX: (value: string) => string;
  series: Series[];
  label: string;
  className?: string;
}
const tick = { fill: "var(--c-text2)", fontSize: 11 };

export function StackedBars({ data, xKey, formatX, series, label, className = "h-full" }: Props) {
  const f = useFormat();
  return (
    <figure aria-label={label} className={`flex min-h-0 flex-col ${className}`}>
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 400, height: 160 }}>
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap="28%" maxBarSize={28}>
            <CartesianGrid vertical={false} stroke="var(--c-line)" />
            <XAxis
              dataKey={xKey}
              tickFormatter={formatX}
              tick={tick}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              tick={tick}
              tickLine={false}
              axisLine={false}
              width={36}
              allowDecimals={false}
              tickFormatter={(v: number) => f.num(v)}
            />
            <Tooltip
              cursor={{ fill: "var(--c-hover)", stroke: "none" }}
              labelFormatter={(v) => formatX(String(v))}
              formatter={(value, name) => [f.num(Number(value)), String(name)]}
              contentStyle={{
                background: "var(--c-raised)",
                border: "1px solid var(--c-line-strong)",
                borderRadius: 8,
                boxShadow: "var(--shadow-2)",
                padding: "6px 10px",
              }}
              labelStyle={{ color: "var(--c-text)", fontWeight: 600 }}
              itemStyle={{ color: "var(--c-text2)", padding: 0 }}
            />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId="a"
                fill={s.color}
                radius={i === series.length - 1 ? [3, 3, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-1 flex flex-wrap gap-x-4 text-sm text-text2">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-[2px]" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
