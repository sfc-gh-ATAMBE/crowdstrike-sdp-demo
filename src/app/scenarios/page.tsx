"use client";
import { fmtMoneyM } from "@/lib/utils";
import { useState, useMemo } from "react";
import { useApp } from "@/lib/context";
import { usePlanning } from "@/lib/planning-context";
import { DimensionSelectors } from "@/components/dimension-selectors";
import { KpiCard } from "@/components/kpi-card";
import { WaterfallChart, WaterfallStep } from "@/components/waterfall-chart";
import { ChartCard, SeriesConfig, ChartType } from "@/components/chart-picker";
import { MultiChart } from "@/components/multi-chart";
import { SegmentedToggle } from "@/components/segmented-toggle";
import { PageDashboard } from "@/components/page-dashboard";
import { CURRENCY_CODE } from "@/lib/planning-constants";
import { CONFIG } from "@/lib/industry-config-data";

interface Scenario {
  id: string;
  name: string;
  description: string;
  probability: number;
  color: string;
  pnl: Record<string, number>;
}

const PNL_LINES = ["Revenue", "Cost of Revenue", "Gross Profit", "Operating Expenses", "EBIT", "Net Income"];

interface SliderConfig {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
}

// ARR-driven levers (USD M). Revenue is ARR recognised ratably, so it follows
// beginning and ending ARR; Falcon Flex commitments ramp, delaying recognition.
const SLIDERS: SliderConfig[] = [
  { id: "nnarr", label: "Net New ARR Growth (%)", min: -20, max: 40, step: 1, defaultValue: 22, unit: "%" },
  { id: "grr", label: "Gross Retention (%)", min: 90, max: 99, step: 0.5, defaultValue: 97, unit: "%" },
  { id: "flex", label: "Falcon Flex Share of New ARR (%)", min: 20, max: 80, step: 5, defaultValue: 50, unit: "%" },
  { id: "sm_pct", label: "S&M as % of Revenue", min: 25, max: 40, step: 0.5, defaultValue: 31, unit: "%" },
];

const PRESETS: Record<string, Record<string, number>> = {
  conservative: { "nnarr": 8, "grr": 96, "flex": 35, "sm_pct": 30 },
  base: { "nnarr": 22, "grr": 97, "flex": 50, "sm_pct": 31 },
  aggressive: { "nnarr": 32, "grr": 97.5, "flex": 65, "sm_pct": 33 },
};

// FY2026 public top line: ending ARR $5.25B, net new ARR $1.01B, revenue $4.81B.
const BASE_REVENUE = 4_810;
const BEGIN_ARR = 5_250;
const BASE_NNARR = 1_010;
const BASE_GRR = 97;
const SUB_RECOGNITION = 0.958;   // ratable recognition of average ARR in the year
const SERVICES = 290;
const COGS_PCT = 0.215;
const RD_GA_PCT = 0.231;         // non-GAAP R&D + G&A as % of revenue

// Single what-if P&L model — used by the scenarios, simulator, tornado,
// waterfall and efficient frontier so every view reconciles.
function computeWhatIf(values: Record<string, number>) {
  const nnarr = BASE_NNARR * (1 + values["nnarr"] / 100);
  const retentionDelta = BEGIN_ARR * (values["grr"] - BASE_GRR) / 100;
  const endArr = BEGIN_ARR + nnarr + retentionDelta;
  // Flex commitments ramp: each point of Flex share above 50% defers ~8% of that ARR's first-year revenue
  const flexDeferral = nnarr * (values["flex"] - 50) / 100 * 0.08;
  const netRevenue = Math.round(SUB_RECOGNITION * (BEGIN_ARR + endArr) / 2 - flexDeferral + SERVICES);
  const cogs = Math.round(netRevenue * COGS_PCT);
  const grossProfit = netRevenue - cogs;
  const opex = Math.round(netRevenue * (RD_GA_PCT + values["sm_pct"] / 100));
  const ebit = grossProfit - opex;
  const ni = Math.round(ebit * 0.83);
  return {
    netRevenue, cogs, grossProfit, opex, ebit, ni, endArr: Math.round(endArr),
    ebitMargin: ebit / netRevenue * 100,
    gmPct: grossProfit / netRevenue * 100,
  };
}

function scenarioPnl(values: Record<string, number>): Record<string, number> {
  const r = computeWhatIf(values);
  return { "Revenue": r.netRevenue, "Cost of Revenue": r.cogs, "Gross Profit": r.grossProfit, "Operating Expenses": r.opex, "EBIT": r.ebit, "Net Income": r.ni };
}

const SCENARIOS: Scenario[] = [
  {
    id: "base", name: "Base Case (Q3 Forecast)", color: "var(--accent)",
    description: "Net new ARR +22% to about $1.23B, gross retention 97%, half of new ARR on Falcon Flex, S&M at 31% of revenue.",
    probability: 50,
    pnl: scenarioPnl(PRESETS.base),
  },
  {
    id: "upside-1", name: "Flex Re-ups & SIEM Displacement", color: "var(--color-favorable)",
    description: "Net new ARR +32% as Flex customers re-up and legacy SIEM end-of-life deals land; S&M stepped up to 33%.",
    probability: 20,
    pnl: scenarioPnl(PRESETS.aggressive),
  },
  {
    id: "upside-2", name: "Efficiency First", color: "var(--chart-3)",
    description: "Net new ARR +15% with S&M held at 29% of revenue; gross retention 97.5%.",
    probability: 15,
    pnl: scenarioPnl({ "nnarr": 15, "grr": 97.5, "flex": 50, "sm_pct": 29 }),
  },
  {
    id: "cost-pressure", name: "Public Sector & Macro Slowdown", color: "var(--color-unfavorable)",
    description: "Net new ARR +8%, gross retention 96%, slower Flex conversion (35%).",
    probability: 15,
    pnl: scenarioPnl(PRESETS.conservative),
  },
];

const BASE_EBIT = SCENARIOS[0].pnl["EBIT"];

function TornadoChart({ sliders, values }: { sliders: SliderConfig[]; values: Record<string, number> }) {
  const bars = useMemo(() => {
    return sliders.map(s => {
      const computeEbit = (val: number) => computeWhatIf({ ...values, [s.id]: val }).ebit;
      const ebitAtMin = computeEbit(s.min);
      const ebitAtMax = computeEbit(s.max);
      const low = Math.min(ebitAtMin, ebitAtMax);
      const high = Math.max(ebitAtMin, ebitAtMax);
      const current = computeEbit(values[s.id]);
      return { label: s.label, low, high, current, range: high - low };
    }).sort((a, b) => b.range - a.range);
  }, [sliders, values]);

  const allVals = bars.flatMap(b => [b.low, b.high]);
  const globalMin = Math.min(...allVals);
  const globalMax = Math.max(...allVals);
  const pad = (globalMax - globalMin) * 0.1 || 100;
  const dMin = globalMin - pad;
  const dMax = globalMax + pad;
  const span = dMax - dMin;
  const labelW = 130;
  const numW = 65;
  const chartW = 330;
  const toX = (v: number) => labelW + numW + ((v - dMin) / span) * chartW;
  const baseX = toX(bars[0]?.current ?? 0);
  const barH = 38;
  const gap = 6;
  const totalH = bars.length * (barH + gap) + 16;
  const svgW = labelW + numW + chartW + numW;
  const fmt = (v: number) => {
    if (Math.abs(v) >= 10_000) return `${(v / 1000).toFixed(1)}B`;
    return `${v.toLocaleString()}M`;
  };

  return (
    <svg width="100%" viewBox={`0 0 ${svgW} ${totalH}`} preserveAspectRatio="xMidYMid meet">
      <line x1={baseX} y1={0} x2={baseX} y2={totalH} stroke="var(--bg-card-border)" strokeWidth={1} strokeDasharray="4 3" />
      {bars.map((b, i) => {
        const y = i * (barH + gap) + 6;
        const x1 = toX(b.low);
        const x2 = toX(b.high);
        const cy = y + barH / 2;
        return (
          <g key={b.label}>
            <text x={labelW - 8} y={cy} fill="var(--text-secondary)" fontSize={12} fontWeight={500} dominantBaseline="middle" textAnchor="end">{b.label}</text>
            <text x={labelW + numW - 6} y={cy} fill="var(--color-unfavorable)" fontSize={10} fontWeight={600} dominantBaseline="middle" textAnchor="end">{fmt(b.low)}</text>
            <rect x={Math.min(x1, baseX)} y={y + 7} width={Math.max(Math.abs(baseX - x1), 3)} height={barH - 14} rx={4}
              fill="var(--color-unfavorable)" opacity={0.65} />
            <rect x={baseX} y={y + 7} width={Math.max(Math.abs(x2 - baseX), 3)} height={barH - 14} rx={4}
              fill="var(--color-favorable)" opacity={0.65} />
            <text x={labelW + numW + chartW + 6} y={cy} fill="var(--color-favorable)" fontSize={10} fontWeight={600} dominantBaseline="middle" textAnchor="start">{fmt(b.high)}</text>
          </g>
        );
      })}
    </svg>
  );
}

function MiniGauge({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const r = 28;
  const circumference = Math.PI * r;
  const offset = circumference * (1 - pct / 100);
  return (
    <svg width={64} height={38} viewBox="0 0 64 38">
      <path d={`M 4 36 A ${r} ${r} 0 0 1 60 36`} fill="none" stroke="var(--bg-secondary)" strokeWidth={5} strokeLinecap="round" />
      <path d={`M 4 36 A ${r} ${r} 0 0 1 60 36`} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round"
        strokeDasharray={`${circumference}`} strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 0.4s var(--ease-out)" }} />
      <text x={32} y={34} textAnchor="middle" fill="var(--text-primary)" fontSize={12} fontWeight={700}>{value.toFixed(1)}%</text>
    </svg>
  );
}

export default function ScenariosPage() {
  const { currentRole, currentPhase } = useApp();
  const [activeTab, setActiveTab] = useState<"simulator" | "comparison">("simulator");
  const [selectedScenarios, setSelectedScenarios] = useState<Set<string>>(new Set(SCENARIOS.map(s => s.id)));
  const [sliderValues, setSliderValues] = useState<Record<string, number>>(
    Object.fromEntries(SLIDERS.map(s => [s.id, s.defaultValue]))
  );
  const [activePreset, setActivePreset] = useState<"conservative" | "base" | "aggressive">("base");

  const setSlider = (id: string, val: number) => {
    setSliderValues(prev => ({ ...prev, [id]: val }));
    setActivePreset("base");
  };
  const applyPreset = (name: "conservative" | "base" | "aggressive") => {
    setSliderValues(PRESETS[name]);
    setActivePreset(name);
  };

  const whatIfPnl = useMemo(() => computeWhatIf(sliderValues), [sliderValues]);

  // Efficient frontier (MANDATORY on scenarios): sweep levers through the SAME what-if model
  const frontierData = useMemo(() => {
    const steps = (s: SliderConfig, n: number) => Array.from({ length: n }, (_, i) => s.min + (s.max - s.min) * i / (n - 1));
    const pts: Record<string, any>[] = [];
    for (const a of steps(SLIDERS[0], 6)) for (const b of steps(SLIDERS[1], 4)) for (const d of steps(SLIDERS[3], 6)) {
      const v = { ...sliderValues, [SLIDERS[0].id]: a, [SLIDERS[1].id]: b, [SLIDERS[3].id]: d };
      const r = computeWhatIf(v);
      pts.push({ name: `${SLIDERS[0].label} ${a.toFixed(1)} · ${SLIDERS[1].label} ${b.toFixed(1)} · ${SLIDERS[3].label} ${d.toFixed(0)}`, "Operating Expenses": r.opex, "EBIT": r.ebit, meets: r.ebit >= BASE_EBIT, current: false });
    }
    pts.push({ name: "Current what-if", "Operating Expenses": whatIfPnl.opex, "EBIT": whatIfPnl.ebit, meets: whatIfPnl.ebit >= BASE_EBIT, current: true });
    return pts;
  }, [sliderValues, whatIfPnl]);

  const waterfallData: WaterfallStep[] = useMemo(() => {
    // Apply each lever in turn from the base case so the steps sum to the what-if EBIT
    const steps = ["nnarr", "grr", "flex", "sm_pct"];
    const labels = ["Net New ARR", "Retention", "Flex Mix", "S&M Investment"];
    let cur = { ...PRESETS.base };
    let prevEbit = computeWhatIf(cur).ebit;
    const deltas = steps.map((id, i) => {
      cur = { ...cur, [id]: sliderValues[id] };
      const e = computeWhatIf(cur).ebit;
      const d = { name: labels[i], value: e - prevEbit };
      prevEbit = e;
      return d;
    });
    return [
      { name: "Base EBIT", value: BASE_EBIT, isBase: true },
      ...deltas,
      { name: "What-If EBIT", value: 0, isResult: true },
    ];
  }, [sliderValues]);

  const toggleScenario = (id: string) => {
    setSelectedScenarios(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  };

  const activeScenarios = SCENARIOS.filter(s => selectedScenarios.has(s.id));
  const ebitMargins = activeScenarios.map(s => (s.pnl["EBIT"] / s.pnl["Revenue"] * 100));
  const bestEBIT = ebitMargins.length ? Math.max(...ebitMargins) : 0;
  const worstEBIT = ebitMargins.length ? Math.min(...ebitMargins) : 0;
  const spread = bestEBIT - worstEBIT;

  const weightedEbit = useMemo(() => {
    const totalProb = activeScenarios.reduce((s, sc) => s + sc.probability, 0);
    if (totalProb === 0) return 0;
    return activeScenarios.reduce((s, sc) => s + (sc.probability / totalProb) * sc.pnl["EBIT"], 0);
  }, [activeScenarios]);

  const chartData = PNL_LINES.map(line => {
    const row: Record<string, any> = { name: line };
    activeScenarios.forEach(s => { row[s.name] = s.pnl[line]; });
    return row;
  });

  const fmtM = (v: number) => {
    if (Math.abs(v) >= 1000) return `USD ${(v / 1000).toFixed(1)}B`;
    return `USD ${v.toLocaleString()}M`;
  };
  const fmtShort = (v: number) => Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}B` : `${v}M`;

  const basePnl = SCENARIOS.find(s => s.id === "base")!.pnl;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 60px)", overflow: "hidden" }}>
      {/* Page header */}
      <div style={{ flexShrink: 0, padding: "0 0 var(--space-4)" }}>
        <h2 style={{ font: "var(--font-heading)", color: "var(--text-primary)", marginBottom: "var(--space-1)" }}>Scenario Analysis</h2>
        <p style={{ font: "var(--font-body)", color: "var(--text-secondary)" }}>
          Model real-time P&L impact with assumption sliders, or compare probability-weighted scenarios side-by-side.
        </p>

        <div className="filter-bar" style={{ marginTop: "var(--space-3)" }}>
          <DimensionSelectors />
        </div>

        {/* KPI row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--space-5)", marginBottom: "var(--space-5)" }}>
          <KpiCard label="What-If EBIT" value={fmtMoneyM(whatIfPnl.ebit)} delta={Number((whatIfPnl.ebitMargin - 25.0).toFixed(1))} deltaLabel="vs base" period="FY26" sparkData={[24.2, 24.5, 24.8, 25.0, whatIfPnl.ebitMargin]} status={whatIfPnl.ebitMargin >= 24 ? "positive" : "neutral"} />
          <KpiCard label="Gross Margin" value={`${whatIfPnl.gmPct.toFixed(1)}%`} delta={Number((whatIfPnl.gmPct - 60.0).toFixed(1))} deltaLabel="vs plan" period="FY26" sparkData={[59, 59.5, 60, 60.2, whatIfPnl.gmPct]} status={whatIfPnl.gmPct >= 58 ? "positive" : "negative"} />
          <KpiCard label="E[EBIT] Weighted" value={fmtMoneyM(weightedEbit)} delta={Number(((weightedEbit / (activeScenarios[0]?.pnl["Revenue"] || 1) * 100) - 25.0).toFixed(1))} deltaLabel="vs 25% target" period="FY26" sparkData={[4.8, 4.9, 5.0, 5.1, weightedEbit / 1000]} status={weightedEbit >= 5000 ? "positive" : "neutral"} />
          <KpiCard label="Scenario Spread" value={`${spread.toFixed(1)}pp`} delta={spread > 5 ? -1 : 1} deltaLabel={spread > 5 ? "wide risk" : "contained"} sparkData={[3.8, 4.0, 4.2, 4.8, 5.1, spread]} status={spread > 8 ? "negative" : spread > 5 ? "neutral" : "positive"} />
        </div>

        <SegmentedToggle
          options={[
            { value: "simulator" as const, label: "What-If Simulator" },
            { value: "comparison" as const, label: "Version Comparison" },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {/* Scrollable content */}
      <div style={{ flex: 1, overflowY: "auto", paddingBottom: "var(--space-10)" }}>
        <PageDashboard pageSlug="scenarios" />

        {activeTab === "simulator" && (
          <>
            {/* Top row: Assumptions + P&L table side by side */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-5)", marginBottom: "var(--space-5)" }}>
              {/* Left: Assumption Control Panel */}
              <div className="glass-card" style={{ padding: "var(--space-5)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-4)" }}>
                  <div>
                    <div style={{ font: "var(--font-subheading)", color: "var(--text-primary)", marginBottom: "var(--space-1)" }}>Assumption Control Panel</div>
                    <div style={{ font: "var(--font-caption)", color: "var(--text-muted)" }}>Drag sliders to model real-time P&L impact.</div>
                  </div>
                  <SegmentedToggle
                    options={[
                      { value: "conservative" as const, label: "Conservative" },
                      { value: "base" as const, label: "Base" },
                      { value: "aggressive" as const, label: "Aggressive" },
                    ]}
                    value={activePreset}
                    onChange={applyPreset}
                    size="sm"
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-5)" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                    {SLIDERS.slice(0, 2).map(s => (
                      <div key={s.id}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "var(--space-2)" }}>
                          <label style={{ font: "var(--font-body)", fontWeight: 500, color: "var(--text-secondary)" }}>{s.label}</label>
                          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--accent)", fontFeatureSettings: '"tnum"' }}>
                            {sliderValues[s.id].toFixed(1)}{s.unit}
                          </span>
                        </div>
                        <input type="range" className="sim-slider" min={s.min} max={s.max} step={s.step} value={sliderValues[s.id]}
                          onChange={e => setSlider(s.id, parseFloat(e.target.value))} />
                        <div style={{ display: "flex", justifyContent: "space-between", font: "var(--font-caption)", color: "var(--text-muted)", marginTop: "var(--space-1)" }}>
                          <span>{s.min}{s.unit}</span><span>{s.max}{s.unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                    {SLIDERS.slice(2, 4).map(s => (
                      <div key={s.id}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "var(--space-2)" }}>
                          <label style={{ font: "var(--font-body)", fontWeight: 500, color: "var(--text-secondary)" }}>{s.label}</label>
                          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--accent)", fontFeatureSettings: '"tnum"' }}>
                            {sliderValues[s.id].toFixed(1)}{s.unit}
                          </span>
                        </div>
                        <input type="range" className="sim-slider" min={s.min} max={s.max} step={s.step} value={sliderValues[s.id]}
                          onChange={e => setSlider(s.id, parseFloat(e.target.value))} />
                        <div style={{ display: "flex", justifyContent: "space-between", font: "var(--font-caption)", color: "var(--text-muted)", marginTop: "var(--space-1)" }}>
                          <span>{s.min}{s.unit}</span><span>{s.max}{s.unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: What-If P&L summary table */}
              <div className="card" style={{ overflow: "hidden", padding: 0, alignSelf: "start" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--bg-card-border)" }}>
                    <th style={{ padding: "var(--space-3) var(--space-4)", textAlign: "left", font: "var(--font-caption)", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)" }}>P&L Line</th>
                    <th style={{ padding: "var(--space-3) var(--space-3)", textAlign: "right", font: "var(--font-caption)", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)" }}>Base</th>
                    <th style={{ padding: "var(--space-3) var(--space-3)", textAlign: "right", font: "var(--font-caption)", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--accent)" }}>What-If</th>
                    <th style={{ padding: "var(--space-3) var(--space-3)", textAlign: "right", font: "var(--font-caption)", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)" }}>Delta</th>
                    <th style={{ padding: "var(--space-3) var(--space-3)", textAlign: "right", font: "var(--font-caption)", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)", width: 100 }}>Impact</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: "Revenue", base: basePnl["Revenue"], whatif: whatIfPnl.netRevenue },
                    { label: "Cost of Revenue", base: basePnl["Cost of Revenue"], whatif: whatIfPnl.cogs },
                    { label: "Gross Profit", base: basePnl["Gross Profit"], whatif: whatIfPnl.grossProfit },
                    { label: "Operating Expenses", base: basePnl["Operating Expenses"], whatif: whatIfPnl.opex },
                    { label: "EBIT", base: basePnl["EBIT"], whatif: whatIfPnl.ebit },
                    { label: "Net Income", base: basePnl["Net Income"], whatif: whatIfPnl.ni },
                  ].map(row => {
                    const delta = row.whatif - row.base;
                    const pctChange = row.base !== 0 ? (delta / row.base * 100) : 0;
                    const isBold = row.label === "EBIT" || row.label === "Net Income" || row.label === "Gross Profit";
                    return (
                      <tr key={row.label} className="table-row-hover" style={{ borderBottom: "1px solid var(--bg-card-border)" }}>
                        <td style={{ padding: "var(--space-2) var(--space-4)", fontWeight: isBold ? 700 : 400, fontSize: 13 }}>{row.label}</td>
                        <td style={{ padding: "var(--space-2) var(--space-3)", textAlign: "right", fontFeatureSettings: '"tnum"', color: "var(--text-secondary)" }}>{fmtM(row.base)}</td>
                        <td style={{ padding: "var(--space-2) var(--space-3)", textAlign: "right", fontWeight: 600, color: "var(--accent)", fontFeatureSettings: '"tnum"' }}>{fmtM(row.whatif)}</td>
                        <td style={{ padding: "var(--space-2) var(--space-3)", textAlign: "right", fontWeight: 600, color: delta >= 0 ? "var(--color-favorable)" : "var(--color-unfavorable)", fontFeatureSettings: '"tnum"' }}>
                          {delta >= 0 ? "+" : "−"}{fmtShort(Math.abs(delta))}
                        </td>
                        <td style={{ padding: "var(--space-2) var(--space-3)", textAlign: "right" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 6 }}>
                            <div style={{ width: 50, height: 6, borderRadius: 3, background: "var(--bg-secondary)", overflow: "hidden" }}>
                              <div style={{
                                width: `${Math.min(100, Math.abs(pctChange) * 5)}%`, height: "100%", borderRadius: 3,
                                background: delta >= 0 ? "var(--color-favorable)" : "var(--color-unfavorable)",
                                transition: "width 0.3s var(--ease-out)",
                              }} />
                            </div>
                            <span style={{ font: "var(--font-caption)", fontWeight: 600, color: delta >= 0 ? "var(--color-favorable)" : "var(--color-unfavorable)", fontFeatureSettings: '"tnum"', minWidth: 36, textAlign: "right" }}>
                              {pctChange >= 0 ? "+" : ""}{pctChange.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </div>

            {/* Bottom row: Charts side by side */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-5)" }}>
              <div className="card" style={{ padding: "var(--space-5)" }}>
                <div style={{ marginBottom: "var(--space-3)" }}>
                  <div style={{ font: "var(--font-subheading)", color: "var(--text-primary)" }}>EBIT Bridge</div>
                  <div style={{ font: "var(--font-caption)", color: "var(--text-muted)", marginTop: "var(--space-1)" }}>{CURRENCY_CODE} M contribution per assumption change</div>
                </div>
                <WaterfallChart data={waterfallData} height={180} formatValue={v => {
                  if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(1)}B`;
                  return `${v.toLocaleString()}M`;
                }} />
              </div>
              <div className="card" style={{ padding: "var(--space-5)" }}>
                <div style={{ marginBottom: "var(--space-3)" }}>
                  <div style={{ font: "var(--font-subheading)", color: "var(--text-primary)" }}>Sensitivity Analysis</div>
                  <div style={{ font: "var(--font-caption)", color: "var(--text-muted)", marginTop: "var(--space-1)" }}>EBIT range per assumption (min to max)</div>
                </div>
                <TornadoChart sliders={SLIDERS} values={sliderValues} />
              </div>
            </div>
            <div style={{ marginTop: "var(--space-5)" }}>
              <ChartCard title="Efficient Frontier — Operating Expenses vs EBIT" subtitle={`${frontierData.length - 1} lever combinations · coloured = beats Base EBIT · ★ = current what-if`} chartId="scenario-frontier" defaultType="frontier" height={300} seriesNames={["Operating Expenses", "EBIT"]}>
                {(series: SeriesConfig[], showLabels: boolean, h: number, globalType: ChartType, labelCfg: any) => (
                  <MultiChart data={frontierData} series={series} globalType={globalType} height={h} xKey="name" labelConfig={labelCfg}
                    frontier={{ meetsKey: "meets", selectedKey: "current", minimizeX: false, maximizeY: true }}
                    referenceLines={[{ y: BASE_EBIT, label: "Base EBIT" }]} yTickFormatter={fmtShort} tooltipFormatter={fmtM} />
                )}
              </ChartCard>
            </div>
          </>
        )}

        {activeTab === "comparison" && (
          <>
            {/* Scenario toggle chips */}
            <div style={{ display: "flex", gap: "var(--space-2)", marginBottom: "var(--space-5)", flexWrap: "wrap" }}>
              {SCENARIOS.map(s => (
                <button key={s.id} onClick={() => toggleScenario(s.id)} style={{
                  padding: "6px 16px", borderRadius: "var(--radius-xl)", fontSize: 12, fontWeight: 600, cursor: "pointer",
                  border: "none",
                  background: selectedScenarios.has(s.id) ? "var(--accent)" : "var(--bg-secondary)",
                  color: selectedScenarios.has(s.id) ? "#fff" : "var(--text-secondary)",
                  boxShadow: selectedScenarios.has(s.id) ? "var(--shadow-xs)" : "none",
                  transition: "all var(--transition-fast)",
                }}>
                  {s.name} ({s.probability}%)
                </button>
              ))}
            </div>

            {/* Scenario outcome cards with gauges */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--space-4)", marginBottom: "var(--space-5)" }}>
              {activeScenarios.map(s => {
                const margin = s.pnl["EBIT"] / s.pnl["Revenue"] * 100;
                return (
                  <div key={s.id} className="card" style={{ padding: "var(--space-4)", textAlign: "center" }}>
                    <MiniGauge value={margin} max={30} color={s.color} />
                    <div style={{ font: "var(--font-subheading)", fontSize: 13, color: "var(--text-primary)", marginTop: "var(--space-2)" }}>{s.name}</div>
                    <div style={{ font: "var(--font-caption)", color: "var(--text-muted)", marginTop: 2 }}>
                      EBIT {CURRENCY_CODE} {fmtShort(s.pnl["EBIT"])}
                    </div>
                    <div style={{
                      marginTop: "var(--space-2)", display: "inline-block",
                      padding: "2px 10px", borderRadius: "var(--radius-xl)", fontSize: 10, fontWeight: 600,
                      background: `color-mix(in srgb, ${s.color} 12%, transparent)`, color: s.color,
                    }}>
                      {s.probability}% probability
                    </div>
                    <p style={{ font: "var(--font-caption)", color: "var(--text-secondary)", marginTop: "var(--space-2)", lineHeight: 1.5, textAlign: "left" }}>{s.description}</p>
                  </div>
                );
              })}
            </div>

            {/* Probability-weighted summary bar */}
            <div className="glass-card" style={{ padding: "var(--space-4) var(--space-6)", marginBottom: "var(--space-5)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ font: "var(--font-caption)", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-muted)" }}>Probability-Weighted Expected EBIT</div>
                <div style={{ font: "var(--font-heading)", color: "var(--text-primary)", marginTop: 2 }}>{fmtMoneyM(weightedEbit)}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ font: "var(--font-caption)", color: "var(--text-muted)" }}>E[EBIT] = {activeScenarios.map(s => `${s.probability}%`).join(" + ")}</div>
                <div style={{ font: "var(--font-body)", color: "var(--text-secondary)", marginTop: 2 }}>
                  Weighted margin: {(weightedEbit / (activeScenarios.reduce((s, sc) => s + (sc.probability / 100) * sc.pnl["Revenue"], 0) || 1) * 100).toFixed(1)}%
                </div>
              </div>
            </div>

            {/* P&L comparison chart */}
            <ChartCard title="P&L Comparison Across Scenarios" subtitle="USD M by P&L line" chartId="scenario-compare" defaultType="bar" height={300} seriesNames={activeScenarios.map(s => s.name)}>
              {(series: SeriesConfig[], showLabels: boolean, h: number, globalType: ChartType, labelCfg: any) => (
                <MultiChart data={chartData} series={series} globalType={globalType} height={h} xKey="name" labelConfig={labelCfg} />
              )}
            </ChartCard>

            {/* Comparison table */}
            <div className="card" style={{ marginTop: "var(--space-4)", overflow: "hidden", padding: 0 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--bg-card-border)" }}>
                    <th style={{ padding: "var(--space-3) var(--space-4)", textAlign: "left", font: "var(--font-caption)", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)", minWidth: 140 }}>P&L Line</th>
                    {activeScenarios.map(s => (
                      <th key={s.id} style={{ padding: "var(--space-3) var(--space-3)", textAlign: "right", font: "var(--font-caption)", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)", minWidth: 110 }}>{s.name}</th>
                    ))}
                    <th style={{ padding: "var(--space-3) var(--space-3)", textAlign: "right", font: "var(--font-caption)", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--accent)", minWidth: 110 }}>E[Value]</th>
                  </tr>
                </thead>
                <tbody>
                  {PNL_LINES.map(line => {
                    const totalProb = activeScenarios.reduce((s, sc) => s + sc.probability, 0);
                    const ev = activeScenarios.reduce((s, sc) => s + (sc.probability / (totalProb || 1)) * sc.pnl[line], 0);
                    return (
                      <tr key={line} className="table-row-hover" style={{ borderBottom: "1px solid var(--bg-card-border)" }}>
                        <td style={{ padding: "var(--space-2) var(--space-4)", fontWeight: line === "EBIT" || line === "Net Income" ? 700 : 400, fontSize: 13 }}>{line}</td>
                        {activeScenarios.map(s => (
                          <td key={s.id} style={{ padding: "var(--space-2) var(--space-3)", textAlign: "right", fontWeight: line === "EBIT" || line === "Net Income" ? 700 : 400, color: "var(--text-primary)", fontFeatureSettings: '"tnum"' }}>
                            {fmtM(s.pnl[line])}
                          </td>
                        ))}
                        <td style={{ padding: "var(--space-2) var(--space-3)", textAlign: "right", fontWeight: 700, color: "var(--accent)", fontFeatureSettings: '"tnum"' }}>
                          {fmtM(Math.round(ev))}
                        </td>
                      </tr>
                    );
                  })}
                  <tr style={{ borderTop: "2px solid var(--bg-card-border)", background: "var(--bg-secondary)" }}>
                    <td style={{ padding: "var(--space-2) var(--space-4)", fontWeight: 700 }}>EBIT Margin %</td>
                    {activeScenarios.map(s => (
                      <td key={s.id} style={{ padding: "var(--space-2) var(--space-3)", textAlign: "right", fontWeight: 700, color: "var(--accent)", fontFeatureSettings: '"tnum"' }}>
                        {(s.pnl["EBIT"] / s.pnl["Revenue"] * 100).toFixed(1)}%
                      </td>
                    ))}
                    <td style={{ padding: "var(--space-2) var(--space-3)", textAlign: "right", fontWeight: 700, color: "var(--accent)", fontFeatureSettings: '"tnum"' }}>
                      {(weightedEbit / (activeScenarios.reduce((s, sc) => s + (sc.probability / 100) * sc.pnl["Revenue"], 0) || 1) * 100).toFixed(1)}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
