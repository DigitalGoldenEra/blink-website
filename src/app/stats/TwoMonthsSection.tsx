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
} from "recharts";

type TxTimeSeriesPoint = { date: string; count: number; amount: string };
type TxAnalytics = { series: TxTimeSeriesPoint[]; period: "twoMonths" };

const cardClass = "rounded-3xl bg-white border border-neutral-200 p-6 shadow-sm";

/**
 * Fixed 60-day chart + raw data table — restores the original vertical layout the
 * two locked "Blink 2 months stats" Dune panels used to occupy (one showed the chart
 * view, the other its "Query results" table view), just below the main stats. Unlike
 * AnalyticsCharts below, this window isn't switchable — it mirrors a specific,
 * always-on Dune dashboard rather than an interactive control.
 */
export default function TwoMonthsSection() {
  const [data, setData] = useState<TxAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("https://api.useblinkapp.com/api/stats/analytics?period=twoMonths", {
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
  }, []);

  if (error) return null;

  return (
    <div className="mb-12 w-full space-y-4">
      <h2 className="text-lg font-semibold text-black">Blink 2 months stats</h2>

      <div className={cardClass}>
        <div className="mb-4 text-sm font-medium text-black/55">
          Transaction volume (USDC) — last 60 days
        </div>
        <div className="h-64">
          {loading || !data ? (
            <div className="h-full w-full animate-pulse rounded-2xl bg-neutral-100" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.series} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="twoMonthFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#000000" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#000000" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => d.slice(5)}
                  tick={{ fontSize: 11, fill: "#737373" }}
                  axisLine={false}
                  tickLine={false}
                  interval={6}
                />
                <YAxis tick={{ fontSize: 11, fill: "#737373" }} axisLine={false} tickLine={false} width={50} />
                <Tooltip
                  labelFormatter={(d) => String(d)}
                  formatter={(value) => [Number(value).toLocaleString(), "Volume (USDC)"]}
                  contentStyle={{ borderRadius: 12, border: "1px solid #e5e5e5" }}
                />
                <Area type="monotone" dataKey="amount" stroke="#000000" strokeWidth={2} fill="url(#twoMonthFill)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className={cardClass}>
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm font-medium text-black/55">Query results</span>
          <span className="text-xs text-black/40">{data ? `${data.series.length} rows` : ""}</span>
        </div>
        {loading || !data ? (
          <div className="h-48 w-full animate-pulse rounded-2xl bg-neutral-100" />
        ) : (
          <div className="max-h-80 overflow-y-auto overflow-x-auto rounded-xl border border-neutral-200">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-black/45">
                <tr>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5 text-right">Transactions</th>
                  <th className="px-4 py-2.5 text-right">Volume (USDC)</th>
                </tr>
              </thead>
              <tbody>
                {data.series.map((p) => (
                  <tr key={p.date} className="border-t border-neutral-100">
                    <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-black/70">{p.date}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{p.count.toLocaleString()}</td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {Number(p.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
