"use client";
import { fmtMoney } from "@/lib/utils";
import { useMemo, useState, useCallback } from "react";
import { useApp, PHASE_WRITE_ROLE } from "@/lib/context";
import { usePlanning, useEffectiveEntityFilter, BUSINESS_UNITS, BU_ENTITY_SHARES, PRODUCT_SHARES, CHANNEL_SPLITS } from "@/lib/planning-context";
import { DimensionSelectors } from "@/components/dimension-selectors";
import { ChartCard, SeriesConfig, ChartType } from "@/components/chart-picker";
import { MultiChart } from "@/components/multi-chart";
import { KpiCard } from "@/components/kpi-card";
import { TimePlanningGrid } from "@/components/time-planning-grid";
import type { TimeRow, Period, ForecastMethod, DetectedAnomaly } from "@/components/time-planning-grid";
import { AgentPanel } from "@/components/agent-panel";
import type { AgentProposal } from "@/components/agent-panel";
import { GenerateNarrative } from "@/components/generate-narrative";
import { SegmentedToggle } from "@/components/segmented-toggle";
import { PageHeader } from "@/components/page-header";
import { logEdit } from "@/lib/log-edit";
import DrillDownPanel from "@/components/DrillDownPanel";
import { PageDashboard } from "@/components/page-dashboard";

// ═══════════════════════════════════════════════════════════════
// Revenue Planning — Industry Module Page
// SDP v2.0 Industry Page Template
// ═══════════════════════════════════════════════════════════════

// ─── PERIOD GENERATION ────────────────────────────────────────
function generatePeriods(): Period[] {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const periods: Period[] = [];
  for (let offset = 0; offset < 19; offset++) {
    const date = new Date(currentYear, currentMonth - 7 + offset, 1);
    const y = date.getFullYear();
    const m = date.getMonth();
    periods.push({
      key: `${y}-${String(m + 1).padStart(2, "0")}`,
      label: `${monthNames[m]} ${String(y).slice(2)}`,
      isActual: date < new Date(currentYear, currentMonth, 1),
      fiscalYear: `FY${String(y).slice(2)}`,
    });
  }
  return periods;
}

// ─── MODULE DATA CONFIGURATION ────────────────────────────────
// Phase 4C-2 substitutes these from industry-templates/{tier}/{industry}/modules/{module}.md

const MODULE_SLUG = "/arr-planning";
const MODULE_TITLE = "ARR & Subscription Revenue";
const MODULE_SUBTITLE = "Ending ARR by category — new logo, expansion, contraction and churn — with subscription revenue recognised ratably from ARR";
const MODULE_AGENT_NAME = "Cortex ARR Advisor";
const MODULE_PHASE_NAME = "Q3 Forecast";

// Row definitions: each row generates a time series across all periods
const MODULE_ROWS: Array<{ id: string; label: string; baseValue: number; seasonality: number[]; aiRationale: string }> = [
  { id: "arr-endpoint", label: "Endpoint & Core Platform ARR", baseValue: 2_900_000_000, seasonality: [0.965,0.970,0.975,0.980,0.985,0.990,0.995,1.000,1.005,1.010,1.015,1.020], aiRationale: "The largest ARR block at about $2.9B. Growth now comes mainly from module adoption on existing endpoint customers rather than new seats. The Data Science bookings forecast arrives in USD and is mapped to legal entities by billing entity, so this row needs no currency translation." },
  { id: "arr-cloud", label: "Cloud Security ARR", baseValue: 1_150_000_000, seasonality: [0.965,0.970,0.975,0.980,0.985,0.990,0.995,1.000,1.005,1.010,1.015,1.020], aiRationale: "Cloud security ARR of about $1.15B is growing faster than the platform average. Expansion is driven by runtime protection attached to existing cloud workloads. The forecast follows the Data Science curve with a Q4 seasonal lift from public-sector renewals." },
  { id: "arr-siem", label: "Next-Gen SIEM ARR", baseValue: 700_000_000, seasonality: [0.965,0.970,0.975,0.980,0.985,0.990,0.995,1.000,1.005,1.010,1.015,1.020], aiRationale: "Next-Gen SIEM is the fastest-growing category at about $0.7B of ARR. Most new ARR comes from displacing legacy SIEM vendors at renewal. Data ingestion cost grows with it, so the cost of revenue plan reads the same ARR driver." },
  { id: "arr-identity", label: "Identity Protection ARR", baseValue: 560_000_000, seasonality: [0.965,0.970,0.975,0.980,0.985,0.990,0.995,1.000,1.005,1.010,1.015,1.020], aiRationale: "Identity protection ARR of about $0.56B, mostly sold through Falcon Flex. Flex re-ups convert committed spend into new modules, which shows up here as expansion rather than new logo ARR." },
  { id: "arr-exposure", label: "Exposure Management & IT ARR", baseValue: 420_000_000, seasonality: [0.965,0.970,0.975,0.980,0.985,0.990,0.995,1.000,1.005,1.010,1.015,1.020], aiRationale: "Exposure management and IT automation ARR of about $0.42B. This category depends on Flex conversion; the model ties its expansion to the Flex re-up calendar with a one-quarter lag." },
  { id: "arr-services", label: "Falcon Complete & Services ARR", baseValue: 330_000_000, seasonality: [0.965,0.970,0.975,0.980,0.985,0.990,0.995,1.000,1.005,1.010,1.015,1.020], aiRationale: "Managed detection (Falcon Complete) and recurring services ARR of about $0.33B. Delivery cost is headcount-driven, so its gross margin is planned with the headcount module rather than with cloud cost." },
];

const MODULE_KPIS: Array<{ label: string; value: string; delta: number; sparkData: number[]; calc?: "stock" | "annual" }> = [
  { label: "Ending ARR", value: "", delta: 2.8, sparkData: [5.25,5.45,5.66,5.85,5.97,6.06], calc: "stock" },
  { label: "Net New ARR — FY27 pace", value: "$1.27B", delta: 1.6, sparkData: [1.18,1.2,1.22,1.24,1.25,1.27] },
  { label: "Falcon Flex ARR", value: "$2.80B", delta: 6.1, sparkData: [1.69,1.95,2.2,2.45,2.64,2.8] },
  { label: "Gross Retention", value: "97.0%", delta: 0.0, sparkData: [97.0,97.1,97.0,97.0,96.9,97.0] },
];

const MODULE_CHART_SERIES: string[] = ["Endpoint & Core Platform ARR", "Cloud Security ARR", "Next-Gen SIEM ARR", "Identity Protection ARR", "Exposure Management & IT ARR", "Falcon Complete & Services ARR"];
const MODULE_CHART_DEFAULT: ChartType = "stacked-area" as ChartType;

const MODULE_INSIGHT = `Ending ARR is about $6.06B at Q3 FY27, and net new ARR is pacing to $1.27B for the year against the $1.25B plan. Falcon Flex now carries about $2.80B of ARR, and re-ups move committed spend into SIEM, identity and exposure management. Revenue and bookings come from the Data Science forecasts already in USD and are mapped to legal entities by billing entity, so the ARR plan feeds the P&L by entity without currency translation. Subscription revenue is recognised ratably from the same ARR, so revenue cannot drift from the ARR plan.`;
const MODULE_RECOMMENDATION = `Add the Q4 SIEM displacement pipeline (+$8M net new ARR) and update the Flex-to-identity conversion (+$5M); offset with a 0.4-point endpoint retention haircut (−$12M) until the SMB trend turns.`;

// ─── AI PROPOSALS ─────────────────────────────────────────────
const MODULE_PROPOSALS: AgentProposal[] = [
  { id: "arr-p1", level: "cluster", dimensions: {"ARR Category": "Next-Gen SIEM ARR"}, metric: "Q4 Net New ARR — SIEM ($M)", current_value: 62, proposed_value: 70, confidence: 0.74, rationale: "The renewal calendar shows 41 legacy SIEM contracts expiring in Q4 at accounts that already run the Falcon platform. At the trailing 38% displacement rate that adds about $8M of net new ARR above the current forecast. The Data Science forecast has not yet picked up the last two quarters of win rates.", status: "pending" },
  { id: "arr-p2", level: "cluster", dimensions: {"ARR Category": "Identity Protection ARR"}, metric: "Flex Re-up Conversion to Identity (%)", current_value: 24, proposed_value: 28, confidence: 0.69, rationale: "Customers re-upping Falcon Flex in Q3 moved 28% of the new commitment into identity modules, against 24% in the plan. Updating the conversion rate adds about $5M of identity ARR by year-end, with no change to total Flex bookings.", status: "pending" },
  { id: "arr-p3", level: "leaf", dimensions: {"ARR Category": "Endpoint & Core Platform ARR"}, metric: "Gross Retention — Endpoint (%)", current_value: 97.0, proposed_value: 96.6, confidence: 0.71, rationale: "Contraction in the SMB segment rose for two quarters as customers consolidated seats. Lowering endpoint gross retention by 0.4 points takes about $12M off ending ARR. Accept to keep the forecast prudent, or keep 97% if the SMB win-back programme holds.", status: "pending" },
];

// Tab definitions
const TABS = [
  { value: "summary" as const, label: "ARR by Category" },
  { value: "detail" as const, label: "Category Breakdown" },
  { value: "trend" as const, label: "ARR Trend" },
];
type TabValue = typeof TABS[number]["value"];

// ─── DATA GENERATION ──────────────────────────────────────────

function generateRows(periods: Period[]): TimeRow[] {
  const rows: TimeRow[] = [];
  const totalValues: Record<string, number> = {};
  periods.forEach(p => { totalValues[p.key] = 0; });

  const forecastPeriods = periods.filter(p => !p.isActual);

  for (const rowDef of MODULE_ROWS) {
    const values: Record<string, number> = {};
    const aiSuggestions: Record<string, number> = {};
    const aiSuggestionMeta: Record<string, { confidence: number; signal: string }> = {};

    for (const p of periods) {
      const monthIdx = parseInt(p.key.slice(5)) - 1;
      const season = rowDef.seasonality[monthIdx] || 1.0;
      const value = Math.round(rowDef.baseValue * season);
      values[p.key] = value;
      totalValues[p.key] += value;
    }

    // AI suggestions on 3-4 forecast cells
    for (let i = 1; i < Math.min(5, forecastPeriods.length); i += 2) {
      const fp = forecastPeriods[i];
      const base = values[fp.key];
      if (base > 0) {
        const uplift = 1 + (0.02 + i * 0.008);
        aiSuggestions[fp.key] = Math.round(base * uplift);
        aiSuggestionMeta[fp.key] = {
          confidence: 0.78 + i * 0.03,
          signal: rowDef.aiRationale,
        };
      }
    }

    rows.push({
      id: rowDef.id,
      label: rowDef.label,
      level: 1,
      isGroup: false,
      values,
      aiSuggestions: Object.keys(aiSuggestions).length > 0 ? aiSuggestions : undefined,
      aiRationale: rowDef.aiRationale,
    });
  }

  rows.unshift({
    id: `${MODULE_SLUG.replace(/^\//, "")}-total`,
    label: `Total — ${MODULE_TITLE}`,
    level: 0,
    isGroup: true,
    values: totalValues,
    children: MODULE_ROWS.map(r => r.id),
  });

  return rows;
}

// ─── COMPONENT ────────────────────────────────────────────────

export default function IndustryModulePage() {
  const { currentRole } = useApp();
  const { selectedEntity, selectedBusinessUnit, selectedVersion } = usePlanning();
  const effectiveEntities = useEffectiveEntityFilter();

  const periods = useMemo(() => generatePeriods(), []);
  const [rows, setRows] = useState(() => generateRows(periods));
  const [proposals, setProposals] = useState(MODULE_PROPOSALS);
  const [activeTab, setActiveTab] = useState<TabValue>("summary");
  const [drillState, setDrillState] = useState<{ rowLabel: string; accountCode: string; periodKey: string; periodLabel: string; value: number; isActual: boolean } | null>(null);

  // Compute KPIs from row data
  const kpiValues = useMemo(() => {
    const totalRow = rows.find(r => r.isGroup);
    const actualPeriods = periods.filter(p => p.isActual);
    const lastActual = actualPeriods[actualPeriods.length - 1];
    const last = lastActual && totalRow ? totalRow.values[lastActual.key] || 0 : 0;
    const last12 = actualPeriods.slice(-12).reduce((s, p) => s + (totalRow?.values[p.key] || 0), 0);
    const fmt = (v: number) => Math.abs(v) >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : `$${(v / 1e6).toFixed(1)}M`;
    return MODULE_KPIS.map(kpi => {
      const value = kpi.calc === "stock" ? fmt(last) : kpi.calc === "annual" ? fmt(last12) : kpi.value;
      return { label: kpi.label, value, delta: kpi.delta, sparkData: kpi.sparkData, status: (kpi.delta >= 0 ? "positive" : "negative") as "positive" | "negative" };
    });
  }, [rows, periods]);

  // Chart data from rows
  const chartData = useMemo(() => {
    return periods.map(p => {
      const entry: Record<string, any> = { name: p.label };
      for (const row of rows.filter(r => !r.isGroup)) {
        entry[row.label] = row.values[p.key] || 0;
      }
      return entry;
    });
  }, [rows, periods]);

  // Anomalies computed from data
  const anomalies: DetectedAnomaly[] = useMemo(() => {
    const fp = periods.filter(p => !p.isActual);
    if (fp.length < 5) return [];
    const r0 = rows.find(r => r.id === "arr-siem");
    const r1 = rows.find(r => r.id === "arr-endpoint");
    return [
      { id: "arr-anom-1", rowId: "arr-siem", periodKey: fp[2]?.key || "", severity: "HIGH", description: "SIEM net new ARR in the forecast is flat month on month while the renewal calendar has 41 legacy SIEM contracts expiring. Check whether the Data Science forecast includes the Q4 displacement pipeline.", suggestedValue: Math.round((r0?.values[fp[2]?.key] || 0) * 1.03) },
      { id: "arr-anom-2", rowId: "arr-endpoint", periodKey: fp[4]?.key || "", severity: "MEDIUM", description: "Endpoint ARR growth slows to 0.3% a month, below the trailing 0.5%. SMB contraction explains about half; the rest has no driver in the plan.", suggestedValue: Math.round((r1?.values[fp[4]?.key] || 0) * 0.995) },
    ];
  }, [periods, rows]);

  // Cell edit handler
  const handleCellChange = useCallback((rowId: string, periodKey: string, value: number) => {
    setRows(prev => prev.map(row => {
      if (row.id === rowId) {
        const prevVal = row.values[periodKey] || 0;
        logEdit({ module: MODULE_SLUG, accountCode: rowId, period: periodKey, versionId: 2, previousValue: prevVal, newValue: value, source: "MANUAL" });
        return { ...row, values: { ...row.values, [periodKey]: value } };
      }
      if (row.isGroup) {
        const children = prev.filter(r => !r.isGroup);
        const newTotal = children.reduce((s, c) => s + (c.id === rowId ? value : (c.values[periodKey] || 0)), 0);
        return { ...row, values: { ...row.values, [periodKey]: newTotal } };
      }
      return row;
    }));
  }, []);

  // Proposal handlers
  const handleAcceptProposal = useCallback((id: string) => {
    const proposal = proposals.find(p => p.id === id);
    if (!proposal) return;
    setProposals(prev => prev.map(p => p.id === id ? { ...p, status: "accepted" as const } : p));
    const ratio = proposal.proposed_value / proposal.current_value;
    const targetDim = Object.values(proposal.dimensions)[0];
    setRows(prev => prev.map(row => {
      if (row.label === targetDim || row.id.includes(targetDim.toLowerCase().replace(/[^a-z0-9]/g, "-"))) {
        const updated = { ...row.values };
        const forecasts = periods.filter(p => !p.isActual);
        for (const fp of forecasts) {
          updated[fp.key] = Math.round((updated[fp.key] || 0) * ratio);
        }
        return { ...row, values: updated };
      }
      return row;
    }));
  }, [proposals, periods]);

  const handleRejectProposal = useCallback((id: string, reason: string) => {
    setProposals(prev => prev.map(p => p.id === id ? { ...p, status: "rejected" as const } : p));
  }, []);

  const pendingCount = proposals.filter(p => p.status === "pending").length;

  // Drill-down handler
  const handleDrillDown = useCallback((rowId: string, rowLabel: string, periodKey: string, periodLabel: string, value: number) => {
    setDrillState({ rowLabel, accountCode: rowId, periodKey, periodLabel, value, isActual: periods.find(p => p.key === periodKey)?.isActual || false });
  }, [periods]);

  // $ formatter
  const fmtM = (v: number) => v >= 1e6 ? `$${(v / 1e6).toFixed(0)}M` : `$${(v / 1e3).toFixed(0)}K`;
  const fmtMTooltip = (v: number) => `$${(v / 1e6).toFixed(2)}M`;

  return (
    <>
      <PageHeader title={MODULE_TITLE} subtitle={MODULE_SUBTITLE} badge="AI-Augmented" sticky />
      <DimensionSelectors />
      <PageDashboard pageSlug={MODULE_SLUG} />

      {/* KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--space-5)", margin: "var(--space-5) 0" }}>
        {kpiValues.map((kpi, i) => (
          <KpiCard key={i} label={kpi.label} value={kpi.value} delta={kpi.delta} deltaLabel="vs PY" status={kpi.status} sparkData={kpi.sparkData} />
        ))}
      </div>

      {/* AI Insight Card */}
      <div className="insight-card" style={{ background: "var(--bg-card)", borderRadius: "var(--radius-md)", padding: "16px 20px", marginBottom: "var(--space-5)", borderLeft: "3px solid var(--accent)", boxShadow: "var(--shadow-sm)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <span style={{ background: "var(--ai-gradient)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", fontSize: 13, fontWeight: 700 }}>✦ AI Insight — {MODULE_TITLE}</span>
        </div>
        <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7 }}>{MODULE_INSIGHT}</p>
        <div style={{ marginTop: 10, padding: "8px 14px", background: "rgba(30,95,160,0.04)", borderRadius: "var(--radius-sm)", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--accent)" }}>Recommended:</span>
          <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{MODULE_RECOMMENDATION}</span>
        </div>
      </div>

      {/* Chart */}
      <ChartCard title={MODULE_TITLE + " — Trend"} subtitle="Actuals + Forecast" chartId={`${MODULE_SLUG}-main`} defaultType={MODULE_CHART_DEFAULT} height={300} seriesNames={MODULE_CHART_SERIES}>
        {(series: SeriesConfig[], showLabels: boolean, h: number, globalType: ChartType, labelCfg: any) => (
          <MultiChart data={chartData} series={series} globalType={globalType} height={h} xKey="name" labelConfig={labelCfg} yTickFormatter={fmtM} tooltipFormatter={fmtMTooltip} />
        )}
      </ChartCard>

      {/* Tab Toggle */}
      <div style={{ margin: "var(--space-5) 0 var(--space-3)" }}>
        <SegmentedToggle options={TABS} value={activeTab} onChange={setActiveTab} />
      </div>

      {/* Tab 1 — Summary: Planning Grid + Narrative */}
      {activeTab === "summary" && (
        <>
          <TimePlanningGrid
            rows={rows}
            periods={periods}
            currency="USD"
            onCellChange={handleCellChange}
            onDrillDown={handleDrillDown}
          />
          <div style={{ marginTop: "var(--space-5)" }}>
            <GenerateNarrative phase={MODULE_SLUG} phaseName={MODULE_TITLE} proposals={proposals} />
          </div>
        </>
      )}

      {/* Tab 2 — Detail: Bar chart breakdown + individual rows */}
      {activeTab === "detail" && (
        <>
          <ChartCard title={MODULE_TITLE + " — Breakdown"} subtitle="Component comparison" chartId={`${MODULE_SLUG}-detail`} defaultType="heatmap" height={320} seriesNames={MODULE_CHART_SERIES}>
            {(series: SeriesConfig[], showLabels: boolean, h: number, globalType: ChartType, labelCfg: any) => (
              <MultiChart data={chartData} series={series} globalType={globalType} height={h} xKey="name" labelConfig={labelCfg} yTickFormatter={fmtM} tooltipFormatter={fmtMTooltip} />
            )}
          </ChartCard>
          <TimePlanningGrid
            rows={rows.filter(r => !r.isGroup)}
            periods={periods}
            currency="USD"
            onCellChange={handleCellChange}
            onDrillDown={handleDrillDown}
          />
        </>
      )}

      {/* Tab 3 — Trend: Area chart + full grid */}
      {activeTab === "trend" && (
        <>
          <ChartCard title={MODULE_TITLE + " — Trend"} subtitle="12-month rolling" chartId={`${MODULE_SLUG}-trend`} defaultType="stacked-area" height={320} seriesNames={MODULE_CHART_SERIES}>
            {(series: SeriesConfig[], showLabels: boolean, h: number, globalType: ChartType, labelCfg: any) => (
              <MultiChart data={chartData} series={series} globalType={globalType} height={h} xKey="name" labelConfig={labelCfg} yTickFormatter={fmtM} tooltipFormatter={fmtMTooltip} />
            )}
          </ChartCard>
          <TimePlanningGrid
            rows={rows}
            periods={periods}
            currency="USD"
            onCellChange={handleCellChange}
            onDrillDown={handleDrillDown}
          />
        </>
      )}

      {/* Drill-Down Panel */}
      {drillState && <DrillDownPanel {...drillState} onClose={() => setDrillState(null)} />}

      {/* Agent Panel */}
      <AgentPanel
        proposals={proposals}
        onAccept={handleAcceptProposal}
        onReject={handleRejectProposal}
        agentName={MODULE_AGENT_NAME}
        phaseName={MODULE_PHASE_NAME}
      />
    </>
  );
}
