import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, formatShortCurrency, monthLabel } from "@/lib/format";

type Month = { month: string; income: number; expense: number };

export default function MonthlyBars({ data }: { data: Month[] }) {
  const chartData = data.map((item) => ({
    ...item,
    label: monthLabel(item.month),
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} barGap={5}>
          <CartesianGrid
            strokeDasharray="3 4"
            vertical={false}
            stroke="rgba(148,163,184,0.12)"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#9aa79e" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={48}
            tick={{ fontSize: 11, fill: "#9aa79e" }}
            tickFormatter={(value: number) => formatShortCurrency(value)}
          />
          <Tooltip
            cursor={{ fill: "rgba(74,222,155,0.08)" }}
            formatter={(value, name) => [
              formatCurrency(Number(value)),
              name === "income" ? "Pemasukan" : "Pengeluaran",
            ]}
            contentStyle={{
              borderRadius: 14,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "#0c1712",
              color: "#f2eee2",
              fontSize: 12,
              boxShadow: "0 18px 40px rgba(0,0,0,0.5)",
            }}
            itemStyle={{ color: "#f2eee2" }}
            labelStyle={{ color: "#9aa79e" }}
          />
          <Bar
            dataKey="income"
            fill="#4ade9b"
            radius={[7, 7, 0, 0]}
            maxBarSize={26}
          />
          <Bar
            dataKey="expense"
            fill="#fb7185"
            radius={[7, 7, 0, 0]}
            maxBarSize={26}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
