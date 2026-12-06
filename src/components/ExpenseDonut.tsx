import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { PieChart as PieIcon } from "lucide-react";
import { formatCurrency } from "@/lib/format";

type Slice = { id: string; name: string; color: string; total: number };

export default function ExpenseDonut({
  data,
  total,
}: {
  data: Slice[];
  total: number;
}) {
  if (!data.length) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] text-ink-soft/60">
          <PieIcon className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-ink">Belum ada pengeluaran</p>
        <p className="max-w-[230px] text-xs leading-relaxed text-ink-soft">
          Tambahkan transaksi pengeluaran untuk melihat grafik per kategori.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <div className="relative mx-auto h-56 w-56 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="total"
              nameKey="name"
              innerRadius={68}
              outerRadius={98}
              paddingAngle={3}
              cornerRadius={6}
              strokeWidth={0}
            >
              {data.map((entry) => (
                <Cell key={entry.id} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatCurrency(Number(value))}
              contentStyle={{
                borderRadius: 14,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "#0c1712",
                color: "#f2eee2",
                fontSize: 12,
                boxShadow: "0 18px 40px rgba(0,0,0,0.5)",
              }}
              itemStyle={{ color: "#f2eee2" }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] uppercase tracking-wider text-ink-soft/70">
            Total
          </span>
          <span className="mt-0.5 font-display text-xl font-medium tracking-tight text-ink">
            {formatCurrency(total)}
          </span>
        </div>
      </div>

      <ul className="flex-1 space-y-3">
        {data.map((item) => {
          const pct = total > 0 ? (item.total / total) * 100 : 0;
          return (
            <li key={item.id} className="flex items-center gap-3">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="flex-1 truncate text-sm text-ink-soft">
                {item.name}
              </span>
              <span className="w-9 text-right text-xs tabular-nums text-ink-soft/70">
                {pct.toFixed(0)}%
              </span>
              <span className="w-24 text-right text-sm font-semibold tabular-nums text-ink">
                {formatCurrency(item.total)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
