"use client";
import { useEffect, useState, ReactNode } from "react";
import { BASE } from "@/lib/api-fetch";
import { Database, Cpu } from "lucide-react";

// ─── Data hook: Snowflake first (/api/crwd), deterministic model as initial state ──
export function useDemoData<T>(view: string, initial: T): { data: T; source: "snowflake" | "model"; table?: string } {
  const [state, setState] = useState<{ data: T; source: "snowflake" | "model"; table?: string }>({ data: initial, source: "model" });
  useEffect(() => {
    let alive = true;
    fetch(`${BASE}/api/crwd?view=${view}`)
      .then(r => (r.ok ? r.json() : null))
      .then(j => { if (alive && j?.data) setState({ data: j.data as T, source: j.source, table: j.table }); })
      .catch(() => {});
    return () => { alive = false; };
  }, [view]);
  return state;
}

export function SourceChip({ source, table }: { source: "snowflake" | "model"; table?: string }) {
  const sf = source === "snowflake";
  return (
    <span title={sf ? `Live from ${table}` : "Deterministic demo model (Snowflake not reachable)"}
      style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 600, padding: "3px 8px", borderRadius: 10,
        background: sf ? "rgba(41,181,232,0.12)" : "rgba(100,116,139,0.12)", color: sf ? "#1A6FA0" : "var(--text-muted)" }}>
      {sf ? <Database size={11} /> : <Cpu size={11} />}
      {sf ? (table || "Snowflake") : "Demo model"}
    </span>
  );
}

export function Card({ title, subtitle, right, children, pad = true }: { title?: string; subtitle?: string; right?: ReactNode; children: ReactNode; pad?: boolean }) {
  return (
    <div className="card" style={{ background: "var(--bg-card)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-sm)", border: "1px solid var(--bg-card-border)", marginBottom: "var(--space-5)", overflow: "hidden" }}>
      {title && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px 10px", borderBottom: "1px solid var(--bg-card-border)" }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>{title}</div>
            {subtitle && <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{subtitle}</div>}
          </div>
          {right}
        </div>
      )}
      <div style={{ padding: pad ? "12px 18px 16px" : 0 }}>{children}</div>
    </div>
  );
}

export interface Col<R> { key: string; label: string; align?: "left" | "right" | "center"; render?: (r: R) => ReactNode; width?: number | string }
export function DataTable<R extends Record<string, any>>({ cols, rows, maxHeight, onRowClick, rowKey, footer }: { cols: Col<R>[]; rows: R[]; maxHeight?: number; onRowClick?: (r: R) => void; rowKey?: (r: R, i: number) => string; footer?: ReactNode }) {
  return (
    <div className="custom-scroll" style={{ maxHeight, overflow: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
        <thead className="sticky-thead">
          <tr>
            {cols.map(c => (
              <th key={c.key} style={{ textAlign: c.align || "left", padding: "8px 10px", fontSize: 10, textTransform: "uppercase", letterSpacing: 0.4, color: "var(--text-muted)", fontWeight: 600, background: "var(--bg-secondary)", borderBottom: "1px solid var(--bg-card-border)", whiteSpace: "nowrap", width: c.width }}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={rowKey ? rowKey(r, i) : i} className="table-row-hover" onClick={onRowClick ? () => onRowClick(r) : undefined} style={{ cursor: onRowClick ? "pointer" : undefined }}>
              {cols.map(c => (
                <td key={c.key} className={c.align === "right" ? "tnum" : undefined} style={{ textAlign: c.align || "left", padding: "7px 10px", borderBottom: "1px solid var(--bg-card-border)", color: "var(--text-secondary)", verticalAlign: "top" }}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer}
      </table>
    </div>
  );
}

const PILL: Record<string, [string, string]> = {
  green: ["rgba(16,185,129,0.12)", "#047857"], amber: ["rgba(245,158,11,0.14)", "#B45309"], red: ["rgba(239,68,68,0.12)", "#B91C1C"],
  blue: ["rgba(41,181,232,0.12)", "#1A6FA0"], grey: ["rgba(100,116,139,0.12)", "var(--text-muted)"], purple: ["rgba(139,92,246,0.12)", "#6D28D9"],
};
export function Pill({ tone = "grey", children }: { tone?: keyof typeof PILL; children: ReactNode }) {
  const [bg, fg] = PILL[tone];
  return <span style={{ display: "inline-block", fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 10, background: bg, color: fg, whiteSpace: "nowrap" }}>{children}</span>;
}

export function Insight({ title, children, recommendation }: { title: string; children: ReactNode; recommendation?: ReactNode }) {
  return (
    <div className="insight-card" style={{ background: "var(--bg-card)", borderRadius: "var(--radius-md)", padding: "16px 20px", marginBottom: "var(--space-5)", borderLeft: "3px solid var(--accent)", boxShadow: "var(--shadow-sm)" }}>
      <div style={{ marginBottom: 8 }}>
        <span style={{ background: "var(--ai-gradient)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", fontSize: 13, fontWeight: 700 }}>✦ AI Insight — {title}</span>
      </div>
      <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7 }}>{children}</div>
      {recommendation && (
        <div style={{ marginTop: 10, padding: "8px 14px", background: "rgba(30,95,160,0.04)", borderRadius: "var(--radius-sm)", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--accent)" }}>Recommended:</span>
          <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{recommendation}</span>
        </div>
      )}
    </div>
  );
}

export const usd = (v: number, d = 1) => {
  const a = Math.abs(v), s = v < 0 ? "-" : "";
  if (a >= 1e9) return `${s}$${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(d)}M`;
  if (a >= 1e3) return `${s}$${(a / 1e3).toFixed(0)}K`;
  return `${s}$${a.toFixed(0)}`;
};
export const usdExact = (v: number) => (v === 0 ? "—" : `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`);
export const num = (v: number) => Math.round(v).toLocaleString();
export const pct = (v: number, d = 1) => `${v.toFixed(d)}%`;

export function KpiGrid({ children }: { children: ReactNode }) {
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--space-5)", margin: "var(--space-5) 0" }}>{children}</div>;
}
export function TwoCol({ children, ratio = "1fr 1fr" }: { children: ReactNode; ratio?: string }) {
  return <div style={{ display: "grid", gridTemplateColumns: ratio, gap: "var(--space-5)" }}>{children}</div>;
}
