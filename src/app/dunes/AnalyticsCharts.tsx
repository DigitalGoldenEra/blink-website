"use client";

import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

type Period = "day" | "week" | "month" | "twoMonths" | "year";

// "twoMonths" isn't a switcher option here — it has its own fixed, always-visible
// section (TwoMonthsSection) restoring the original vertical layout the locked
// "Blink 2 months stats" Dune panels used to occupy, just below the main stats.
const PERIODS: { key: Period; label: string }[] = [
  { key: "day", label: "24 Hours" },
  { key: "week", label: "7 Days" },
  { key: "month", label: "30 Days" },
  { key: "year", label: "12 Months" },
];

type TxTimeSeriesPoint = { date: string; count: number; amount: string };

type TxAnalytics = {
  series: TxTimeSeriesPoint[];
  byStatus: { pending: number; completed: number; failed: number; other: number; total: number };
  byChain: Array<{ chain: string; count: number; amount: string; currency: string }>;
  period: Period;
};

const CHAIN_COLORS: Record<string, string> = {
  Base: "#0052ff",
  Solana: "#9945ff",
  Stellar: "#000000",
  Tron: "#ff0013",
  "Bank (Off-chain)": "#16a34a",
};
const FALLBACK_COLORS = ["#6366f1", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#ec4899"];

function chainColor(chain: string, idx: number) {
  return CHAIN_COLORS[chain] ?? FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
}

const STATUS_COLORS: Record<string, string> = {
  completed: "#16a34a",
  pending: "#f59e0b",
  failed: "#ef4444",
  other: "#94a3b8",
};

const cardClass =
  "rounded-3xl bg-white border border-neutral-200 p-6 shadow-sm";

function formatDateLabel(date: string, period: Period) {
  if (period === "day") return date.slice(11); // "HH:00"
  if (period === "year") return date; // "YYYY-MM"
  return date.slice(5); // "MM-DD"
}

export default function AnalyticsCharts() {
  const [period, setPeriod] = useState<Period>("month");
  const [data, setData] = useState<TxAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);

    fetch(`https://api.useblinkapp.com/api/stats/analytics?period=${period}`, {
      headers: { Origin: "https://useblinkapp.com" },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Request failed");
        return res.json();
      })
      .then((json: TxAnalytics) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [period]);

  const statusData = data
    ? (["completed", "pending", "failed", "other"] as const)
        .map((key) => ({ name: key, value: data.byStatus[key] }))
        .filter((d) => d.value > 0)
    : [];

  const chainData = data ? data.byChain.filter((c) => c.count > 0) : [];

  return (
    <div className="mb-12 w-full">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-black">Activity over time</h2>
        <div className="flex gap-1 rounded-full bg-white border border-neutral-200 p-1 shadow-sm">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                period === p.key
                  ? "bg-black text-white"
                  : "text-neutral-600 hover:text-black"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className={cardClass}>
          <p className="text-center text-sm text-neutral-500">
            Couldn&apos;t load activity data right now.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className={`${cardClass} lg:col-span-2`}>
            <div className="mb-4 text-sm font-medium text-black/55">
              Transaction volume (USDC)
            </div>
            <div className="h-72">
              {loading || !data ? (
                <div className="h-full w-full animate-pulse rounded-2xl bg-neutral-100" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.series} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#000000" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#000000" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(d) => formatDateLabel(d, period)}
                      tick={{ fontSize: 11, fill: "#737373" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#737373" }} axisLine={false} tickLine={false} width={50} />
                    <Tooltip
                      labelFormatter={(d) => formatDateLabel(String(d), period)}
                      formatter={(value) => [Number(value).toLocaleString(), "Volume (USDC)"]}
                      contentStyle={{ borderRadius: 12, border: "1px solid #e5e5e5" }}
                    />
                    <Area type="monotone" dataKey="amount" stroke="#000000" strokeWidth={2} fill="url(#volumeFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className={cardClass}>
            <div className="mb-4 text-sm font-medium text-black/55">
              Status mix
            </div>
            <div className="h-72">
              {loading || !data ? (
                <div className="h-full w-full animate-pulse rounded-2xl bg-neutral-100" />
              ) : statusData.length === 0 ? (
                <p className="flex h-full items-center justify-center text-sm text-neutral-400">
                  No activity in this window.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {statusData.map((d) => (
                        <Cell key={d.name} fill={STATUS_COLORS[d.name] ?? "#94a3b8"} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => Number(value).toLocaleString()} />
                    <Legend
                      formatter={(value) => <span className="text-xs capitalize text-neutral-600">{value}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className={`${cardClass} lg:col-span-3`}>
            <div className="mb-4 text-sm font-medium text-black/55">
              Network breakdown
            </div>
            <div className="h-72">
              {loading || !data ? (
                <div className="h-full w-full animate-pulse rounded-2xl bg-neutral-100" />
              ) : chainData.length === 0 ? (
                <p className="flex h-full items-center justify-center text-sm text-neutral-400">
                  No on-chain activity in this window.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chainData}
                      dataKey="count"
                      nameKey="chain"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {chainData.map((d, i) => (
                        <Cell key={d.chain} fill={chainColor(d.chain, i)} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => Number(value).toLocaleString()} />
                    <Legend formatter={(value) => <span className="text-xs text-neutral-600">{value}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
