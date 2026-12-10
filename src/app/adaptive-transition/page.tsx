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

const MODULE_SLUG = "/adaptive-transition";
const MODULE_TITLE = "Adaptive Transition & Data Loads";
const MODULE_SUBTITLE = "P&L loads into Adaptive input intersections (GL Account > Cost Center > Month), refresh timing from Workday and to Snowhouse, and the month-end Workday vs Adaptive comparison";
const MODULE_AGENT_NAME = "Cortex Adaptive Load Agent";
const MODULE_PHASE_NAME = "Month-End Load";

// Row definitions: each row generates a time series across all periods
const MODULE_ROWS: Array<{ id: string; label: string; baseValue: number; seasonality: number[]; aiRationale: string }> = [
  { id: "adt-revenue", label: "Revenue — standard sheet (reporting), USD", baseValue: 490_000_000, seasonality: [1.020,0.960,0.980,0.990,1.000,0.990,1.000,1.010,1.000,1.020,1.010,1.030], aiRationale: "Revenue is reported on a standard sheet in Adaptive. Customer, product and billing data stay out of Adaptive, so there is no need for cube sheets. Actuals arrive from Workday Financials; the forecast is loaded in USD." },
  { id: "adt-cor", label: "Cost of Revenue — modeled sheet, USD", baseValue: 118_000_000, seasonality: [1.060,0.950,1.000,0.980,1.000,1.010,0.970,0.960,1.030,1.010,1.000,1.040], aiRationale: "P&L detail sits on modeled sheets. Data is loaded into bottom-level input intersections (GL Account > Cost Center > Month); Adaptive formulas are not turned off or overridden. Loaded in USD since 2023." },
  { id: "adt-sm", label: "Sales & Marketing (excl. S&W) — modeled sheet, USD", baseValue: 96_000_000, seasonality: [1.060,0.950,1.000,0.980,1.000,1.010,0.970,0.960,1.030,1.010,1.000,1.040], aiRationale: "Non-salary sales and marketing expense loaded in USD to input accounts. Fal.Con and the Q4 field kick-off drive the seasonal peaks. Loads land in input intersections only, so parent totals keep calculating in Adaptive." },
  { id: "adt-rd", label: "R&D (excl. S&W) — modeled sheet, USD", baseValue: 54_000_000, seasonality: [1.060,0.950,1.000,0.980,1.000,1.010,0.970,0.960,1.030,1.010,1.000,1.040], aiRationale: "Non-salary R&D expense, mostly cloud tooling and third-party software, loaded in USD. The comparison report against Workday runs once accounting has finalised the month's postings." },
  { id: "adt-ga", label: "G&A (excl. S&W) — modeled sheet, USD", baseValue: 26_000_000, seasonality: [1.060,0.950,1.000,0.980,1.000,1.010,0.970,0.960,1.030,1.010,1.000,1.040], aiRationale: "Non-salary G&A, including audit, legal and facilities, loaded in USD. GL account and cost center changes reach Adaptive through the daily Workday Financials integration and are tracked in ServiceNow tickets." },
  { id: "adt-sw", label: "Salaries & Wages — modeled sheet, local currency", baseValue: 232_000_000, seasonality: [1.030,0.980,1.000,1.010,1.020,1.030,1.000,0.990,1.000,1.010,1.020,1.050], aiRationale: "Salaries and wages are the one area still loaded in local currency and translated in Adaptive. Everything else moved to USD from 2023; between 2019 and 2022 all loads were in local currency. Rates are checked monthly from the OANDA report accounting sends." },
];

const MODULE_KPIS: Array<{ label: string; value: string; delta: number; sparkData: number[]; calc?: "stock" | "annual" }> = [
  { label: "Workday → Adaptive Refresh", value: "5 min manual · every 2 h", delta: 0.0, sparkData: [2,2,2,2,2,2] },
  { label: "Adaptive → Snowhouse Export", value: "45–60 min", delta: 0.0, sparkData: [55,60,50,45,55,50] },
  { label: "Workday → Snowhouse Actuals", value: "1–2 h, daily", delta: 0.0, sparkData: [1.5,2,1.5,1.8,1.6,1.7] },
  { label: "Loaded P&L (last 7 actual months)", value: "", delta: 2.4, sparkData: [6.9,7.0,7.0,7.1,7.1,7.2], calc: "annual" },
];

const MODULE_CHART_SERIES: string[] = ["Revenue — standard sheet (reporting), USD", "Cost of Revenue — modeled sheet, USD", "Sales & Marketing (excl. S&W) — modeled sheet, USD", "R&D (excl. S&W) — modeled sheet, USD", "G&A (excl. S&W) — modeled sheet, USD", "Salaries & Wages — modeled sheet, local currency"];
const MODULE_CHART_DEFAULT: ChartType = "stacked-bar" as ChartType;

const MODULE_INSIGHT = `Snowflake loads the P&L into Adaptive's bottom-level input intersections (GL Account > Cost Center > Month) and leaves Adaptive formulas on, so parent totals keep calculating. P&L detail sits on modeled sheets and revenue and P&L reporting on standard sheets; cube sheets are not needed because customer, product and billing data stay out of Adaptive. Loads have been in USD since 2023, except salaries and wages, which are still in local currency. A load is confirmed with a Workday vs Adaptive comparison report (Matrix or OfficeConnect) once accounting has finalised the month. Timing: Workday to Adaptive takes 5 minutes on a manual refresh or runs every 2 hours on schedule; the Adaptive forecast export to Snowhouse takes 45–60 minutes; Workday actuals reach Snowhouse in 1–2 hours on the daily job.`;
const MODULE_RECOMMENDATION = `Run a manual Workday refresh after each close-day posting batch to clear the 3 S&W cost centers out of tolerance, then sign off the comparison report; keep the 2-hour schedule outside close.`;

// ─── AI PROPOSALS ─────────────────────────────────────────────
const MODULE_PROPOSALS: AgentProposal[] = [
  { id: "adt-p1", level: "cluster", dimensions: {"Sheet": "Salaries & Wages — modeled sheet, local currency"}, metric: "S&W Cost Centers Out of Tolerance", current_value: 3, proposed_value: 0, confidence: 0.77, rationale: "The Workday vs Adaptive comparison report flags 3 cost centers in Japan and India where S&W differs by more than the tolerance. All three were posted after the scheduled refresh. A manual refresh of actuals from Workday Financials takes about 5 minutes and should clear them before the comparison is signed off.", status: "pending" },
  { id: "adt-p2", level: "cluster", dimensions: {"Sheet": "Revenue — standard sheet (reporting), USD"}, metric: "Close-Day Refresh Lag (hours)", current_value: 2.0, proposed_value: 0.1, confidence: 0.72, rationale: "Outside close, the scheduled Workday to Adaptive refresh every 2 hours is enough because accounting does not post constantly. On the last two close days, trigger the manual refresh (about 5 minutes) after each posting batch so the revenue report reflects final numbers the same hour.", status: "pending" },
  { id: "adt-p3", level: "leaf", dimensions: {"Sheet": "Cost of Revenue — modeled sheet, USD"}, metric: "Adaptive → Snowhouse Export (minutes)", current_value: 60, proposed_value: 45, confidence: 0.64, rationale: "The forecast export from Adaptive to Snowhouse takes 45 minutes to an hour depending on volume. Exporting only the changed versions on close days keeps it near 45 minutes, so the BvA app reads the new forecast sooner.", status: "pending" },
];

// Tab definitions
const TABS = [
  { value: "summary" as const, label: "Loaded P&L by Sheet" },
  { value: "detail" as const, label: "Load Breakdown" },
  { value: "trend" as const, label: "Load Trend" },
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
    const r0 = rows.find(r => r.id === "adt-revenue");
    const r1 = rows.find(r => r.id === "adt-cor");
    return [
      { id: "adt-anom-1", rowId: "adt-revenue", periodKey: fp[2]?.key || "", severity: "HIGH", description: "Revenue in Adaptive is below the Workday ledger for this month: postings made after the last scheduled refresh are missing. Run the manual Workday refresh (about 5 minutes) before the comparison report.", suggestedValue: Math.round((r0?.values[fp[2]?.key] || 0) * 1.01) },
      { id: "adt-anom-2", rowId: "adt-cor", periodKey: fp[4]?.key || "", severity: "MEDIUM", description: "Cost of revenue loaded to a parent account instead of a bottom-level input intersection. Adaptive formulas recalculate the parent and overwrite the load; reload at GL Account > Cost Center > Month.", suggestedValue: Math.round((r1?.values[fp[4]?.key] || 0) * 1.0) },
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
