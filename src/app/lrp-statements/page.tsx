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

const MODULE_SLUG = "/lrp-statements";
const MODULE_TITLE = "LRP Three-Statement & Free Cash Flow";
const MODULE_SUBTITLE = "One-way calculation chain: headcount → cost per head and expense → allocations → P&L by entity, then the consolidated annual balance sheet and FCF in a single pass";
const MODULE_AGENT_NAME = "Cortex LRP Agent";
const MODULE_PHASE_NAME = "Long Range Plan";

// Row definitions: each row generates a time series across all periods
const MODULE_ROWS: Array<{ id: string; label: string; baseValue: number; seasonality: number[]; aiRationale: string }> = [
  { id: "lrp-opinc", label: "Operating income (P&L by entity)", baseValue: 12_000_000, seasonality: [1.060,0.950,1.000,0.980,1.000,1.010,0.970,0.960,1.030,1.010,1.000,1.040], aiRationale: "The P&L is the only statement with an entity dimension. It comes out of the 9-level chain that writes each step to Snowflake tables: headcount, cost per head and expense, exceptions and allocations, then the P&L. The chain cannot loop back on itself." },
  { id: "lrp-interest", label: "Net interest income — input from Google Sheets (Fivetran)", baseValue: 17_000_000, seasonality: [1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000], aiRationale: "Net interest income and interest expense are manual inputs by fiscal year and entity, loaded from Google Sheets through Fivetran. They are not calculated from forecast cash, so nothing feeds back from the balance sheet into the P&L. If the cash outlook changes materially, the input sheet has to be updated by hand." },
  { id: "lrp-tax", label: "Cash taxes", baseValue: -8_000_000, seasonality: [1.350,0.850,0.900,1.150,0.850,0.900,1.050,0.850,0.900,1.100,0.950,1.150], aiRationale: "Cash taxes are derived from the P&L after the chain completes. Like the rest of the cash flow, they are consolidated and annual in the LRP." },
  { id: "lrp-noncash", label: "Non-cash: stock-based comp + D&A", baseValue: 95_000_000, seasonality: [1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000], aiRationale: "Stock-based compensation and depreciation are added back. Both are driven by headcount and capex in the chain, so they move when the hiring plan moves." },
  { id: "lrp-wc", label: "Working capital & deferred revenue", baseValue: 55_000_000, seasonality: [1.350,0.850,0.900,1.150,0.850,0.900,1.050,0.850,0.900,1.100,0.950,1.150], aiRationale: "Billings ahead of revenue build deferred revenue, which is the largest working-capital source of cash. The balance sheet is calculated after the P&L from historical statements, the P&L forecast and builder inputs." },
  { id: "lrp-capex", label: "Capex & capitalised software", baseValue: -44_000_000, seasonality: [1.350,0.850,0.900,1.150,0.850,0.900,1.050,0.850,0.900,1.100,0.950,1.150], aiRationale: "Data centre and cloud capacity, capitalised internal-use software and offices, about 8% of revenue. Capex feeds depreciation in the next run, not in the same pass." },
];

const MODULE_KPIS: Array<{ label: string; value: string; delta: number; sparkData: number[]; calc?: "stock" | "annual" }> = [
  { label: "Free Cash Flow (last 7 actual months)", value: "", delta: 4.2, sparkData: [0.72,0.76,0.79,0.83,0.85,0.88], calc: "annual" },
  { label: "Re-run After One Assumption", value: "< 5 min", delta: 0.0, sparkData: [5,4.6,4.4,4.3,4.2,4.1] },
  { label: "Calculation Chain", value: "9 levels, one-way", delta: 0.0, sparkData: [9,9,9,9,9,9] },
  { label: "Circular References", value: "0", delta: 0.0, sparkData: [0,0,0,0,0,0] },
];

const MODULE_CHART_SERIES: string[] = ["Operating income (P&L by entity)", "Net interest income — input from Google Sheets (Fivetran)", "Cash taxes", "Non-cash: stock-based comp + D&A", "Working capital & deferred revenue", "Capex & capitalised software"];
const MODULE_CHART_DEFAULT: ChartType = "waterfall" as ChartType;

const MODULE_INSIGHT = `SnowPlan avoids circularity instead of iterating through it. The engine is a one-way chain of 9 levels, each writing to Snowflake tables: headcount, cost per head and expense, exceptions and allocations, then the P&L by entity. The balance sheet and free cash flow are calculated afterwards, in a single pass triggered separately, as consolidated annual statements in USD with no entity dimension. Net income flows into retained earnings and cash, but nothing flows back: net interest income and interest expense are manual inputs by fiscal year and entity, loaded from Google Sheets through Fivetran. The tradeoff is that interest does not respond to forecast cash, so a material change such as higher opex or a buyback needs the interest sheet updated by hand. Changing one assumption and re-running takes under 5 minutes. The in-year balance sheet forecast lives in Google Sheets, and in-year cash is moving to the separate FCF app that builds actuals from journals.`;
const MODULE_RECOMMENDATION = `Update the FY28 interest input to about $188M for the buyback scenario and re-run (under 5 minutes); the consolidated balance sheet and FCF follow in one pass.`;

// ─── AI PROPOSALS ─────────────────────────────────────────────
const MODULE_PROPOSALS: AgentProposal[] = [
  { id: "lrp-p1", level: "cluster", dimensions: {"Line": "Net interest income — input from Google Sheets (Fivetran)"}, metric: "FY28 Net Interest Income ($M)", current_value: 204, proposed_value: 188, confidence: 0.73, rationale: "The buyback in the current scenario lowers average cash by about $400M in FY28. Interest is an input and does not respond to the forecast cash balance, so the interest sheet still shows $204M. At a 4% yield, update the FY28 input to about $188M to keep the P&L consistent with the cash outlook.", status: "pending" },
  { id: "lrp-p2", level: "cluster", dimensions: {"Line": "Working capital & deferred revenue"}, metric: "Deferred Revenue Growth (%)", current_value: 22, proposed_value: 20, confidence: 0.67, rationale: "Billings growth in the ARR module slows from 22% to 20% as Flex shifts more customers to annual billing. Lowering deferred revenue growth cuts LRP free cash flow by about $35M a year. The change re-runs in under 5 minutes.", status: "pending" },
  { id: "lrp-p3", level: "leaf", dimensions: {"Line": "Capex & capitalised software"}, metric: "Capex % of Revenue", current_value: 8.0, proposed_value: 7.5, confidence: 0.62, rationale: "Cloud capacity commitments for FY28 are 6% below the plan assumption. Moving capex from 8.0% to 7.5% of revenue adds about $30M of free cash flow; depreciation follows in the next run.", status: "pending" },
];

// Tab definitions
const TABS = [
  { value: "summary" as const, label: "FCF Build" },
  { value: "detail" as const, label: "FCF Components" },
  { value: "trend" as const, label: "FCF Trend" },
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
    const r0 = rows.find(r => r.id === "lrp-interest");
    const r1 = rows.find(r => r.id === "lrp-wc");
    return [
      { id: "lrp-anom-1", rowId: "lrp-interest", periodKey: fp[2]?.key || "", severity: "HIGH", description: "Net interest income is unchanged although the scenario lowers forecast cash by about $400M. Interest is an input, not calculated from cash — update the Google Sheets input for the affected fiscal years.", suggestedValue: Math.round((r0?.values[fp[2]?.key] || 0) * 0.92) },
      { id: "lrp-anom-2", rowId: "lrp-wc", periodKey: fp[4]?.key || "", severity: "MEDIUM", description: "Deferred revenue grows faster than billings in the ARR module for this period. Check the billing-term assumption before the balance sheet run.", suggestedValue: Math.round((r1?.values[fp[4]?.key] || 0) * 0.95) },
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
