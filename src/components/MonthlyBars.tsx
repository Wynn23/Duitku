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
            stroke="#e6e0d2"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#7b857d" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={48}
            tick={{ fontSize: 11, fill: "#7b857d" }}
            tickFormatter={(value: number) => formatShortCurrency(value)}
          />
          <Tooltip
            cursor={{ fill: "rgba(47,125,82,0.07)" }}
            formatter={(value, name) => [
              formatCurrency(Number(value)),
              name === "income" ? "Pemasukan" : "Pengeluaran",
            ]}
            contentStyle={{
              borderRadius: 14,
              border: "1px solid #e2dccd",
              background: "#fffdf8",
              fontSize: 12,
              boxShadow: "0 12px 32px rgba(24,33,28,0.10)",
            }}
          />
          <Bar
            dataKey="income"
            fill="#2f7d52"
            radius={[7, 7, 0, 0]}
            maxBarSize={26}
          />
          <Bar
            dataKey="expense"
            fill="#b8482f"
            radius={[7, 7, 0, 0]}
            maxBarSize={26}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
