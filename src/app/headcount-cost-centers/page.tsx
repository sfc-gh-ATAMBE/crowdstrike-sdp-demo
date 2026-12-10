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

const MODULE_SLUG = "/headcount-cost-centers";
const MODULE_TITLE = "Headcount & Cost Centers";
const MODULE_SUBTITLE = "Salaries and wages by function on Workday Financials entities and cost centers — daily dimension import, alternate rollups and mapping of new cost centers";
const MODULE_AGENT_NAME = "Cortex Headcount Agent";
const MODULE_PHASE_NAME = "Hiring Plan";

// Row definitions: each row generates a time series across all periods
const MODULE_ROWS: Array<{ id: string; label: string; baseValue: number; seasonality: number[]; aiRationale: string }> = [
  { id: "hcc-sm", label: "Sales & Marketing — salaries & wages", baseValue: 98_000_000, seasonality: [1.030,0.980,1.000,1.010,1.020,1.030,1.000,0.990,1.000,1.010,1.020,1.050], aiRationale: "Field sales, channel and marketing headcount. Entity and cost center come from Workday Financials; finance-reporting rollups such as region and segment are alternate hierarchies maintained in Adaptive." },
  { id: "hcc-rd", label: "R&D — salaries & wages", baseValue: 82_000_000, seasonality: [1.030,0.980,1.000,1.010,1.020,1.030,1.000,0.990,1.000,1.010,1.020,1.050], aiRationale: "Platform engineering and threat research. In the LRP, headcount is spread across entities by entity mix and costed at USD cost per head with entity-level location premiums." },
  { id: "hcc-ga", label: "G&A — salaries & wages", baseValue: 29_000_000, seasonality: [1.030,0.980,1.000,1.010,1.020,1.030,1.000,0.990,1.000,1.010,1.020,1.050], aiRationale: "Finance, legal, people and IT. G&A cost centers change most often; each change starts in Workday Financials and reaches Adaptive through the daily integration." },
  { id: "hcc-cor", label: "Falcon Complete & Support — salaries & wages", baseValue: 36_000_000, seasonality: [1.030,0.980,1.000,1.010,1.020,1.030,1.000,0.990,1.000,1.010,1.020,1.050], aiRationale: "Managed detection analysts and customer support, planned against Falcon Complete ARR. Delivery headcount is the main cost driver of services gross margin." },
  { id: "hcc-new", label: "New cost centers pending mapping", baseValue: 1_300_000, seasonality: [1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000], aiRationale: "Cost centers created in Workday Financials this month. Adaptive imports them daily; SnowPlan flags them and a user maps each one to the planning tables before it rolls up." },
  { id: "hcc-alt", label: "Alternate-rollup reclasses (Excel upload)", baseValue: -400_000, seasonality: [1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000], aiRationale: "Snowcast and the BvA app take the hierarchy from an ad hoc Adaptive export today. Because alternate hierarchies do not live in Workday Financials, they will be updated manually or in bulk with an Excel template upload." },
];

const MODULE_KPIS: Array<{ label: string; value: string; delta: number; sparkData: number[]; calc?: "stock" | "annual" }> = [
  { label: "Employees", value: "~11,500", delta: 3.4, sparkData: [10.9,11.0,11.1,11.2,11.4,11.5] },
  { label: "Unmapped Cost Centers", value: "4", delta: 0.0, sparkData: [1,0,2,3,1,4] },
  { label: "Dimension Import from Workday", value: "Daily", delta: 0.0, sparkData: [1,1,1,1,1,1] },
  { label: "Salaries & Wages (last 7 actual months)", value: "", delta: 3.1, sparkData: [1.62,1.64,1.66,1.68,1.7,1.72], calc: "annual" },
];

const MODULE_CHART_SERIES: string[] = ["Sales & Marketing — salaries & wages", "R&D — salaries & wages", "G&A — salaries & wages", "Falcon Complete & Support — salaries & wages", "New cost centers pending mapping", "Alternate-rollup reclasses (Excel upload)"];
const MODULE_CHART_DEFAULT: ChartType = "stacked-area" as ChartType;

const MODULE_INSIGHT = `Entity and cost center are defined in Workday Financials. Adaptive imports them daily through its integration, along with other dimensions used across modeled and standard sheets, and keeps alternate rollups of entity and cost center for finance reporting. SnowPlan takes the structure from an ad hoc Adaptive export; when a new entity or cost center appears it flags it, and a user maps it to the planning table. Snowcast and the BvA app also start from an Adaptive export; because alternate hierarchies do not live in Workday, they will be maintained manually or with an Excel template upload for bulk changes. The headcount studio can be shared by the end of December.`;
const MODULE_RECOMMENDATION = `Map the 4 flagged cost centers before the hiring-plan review and push this quarter's 12 rollup changes to Snowcast and the BvA app with one Excel template upload.`;

// ─── AI PROPOSALS ─────────────────────────────────────────────
const MODULE_PROPOSALS: AgentProposal[] = [
  { id: "hcc-p1", level: "cluster", dimensions: {"Line": "New cost centers pending mapping"}, metric: "Unmapped Cost Centers", current_value: 4, proposed_value: 0, confidence: 0.81, rationale: "SnowPlan flags 4 cost centers created in Workday Financials this month that have no planning mapping. Three follow the parent of an existing cost center in the same function; mapping them now lets $1.3M a month of S&W roll up to the right function before the hiring plan is reviewed.", status: "pending" },
  { id: "hcc-p2", level: "cluster", dimensions: {"Line": "Alternate-rollup reclasses (Excel upload)"}, metric: "Rollup Changes via Excel Template", current_value: 0, proposed_value: 12, confidence: 0.68, rationale: "Twelve cost centers moved between regional rollups in Adaptive this quarter. Apply the same changes to Snowcast and the BvA app with one Excel template upload, so all three show the same finance-reporting hierarchy.", status: "pending" },
  { id: "hcc-p3", level: "leaf", dimensions: {"Line": "R&D — salaries & wages"}, metric: "Q4 R&D Hires", current_value: 140, proposed_value: 120, confidence: 0.63, rationale: "R&D requisitions approved for Q4 are 120 against 140 in the plan. Aligning the plan lowers Q4 R&D S&W by about $2.1M; cost per head stays at the USD rate with the India location premium.", status: "pending" },
];

// Tab definitions
const TABS = [
  { value: "summary" as const, label: "S&W by Function" },
  { value: "detail" as const, label: "Cost Center Breakdown" },
  { value: "trend" as const, label: "S&W Trend" },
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
    const r0 = rows.find(r => r.id === "hcc-new");
    const r1 = rows.find(r => r.id === "hcc-ga");
    return [
      { id: "hcc-anom-1", rowId: "hcc-new", periodKey: fp[2]?.key || "", severity: "HIGH", description: "4 new cost centers from Workday Financials have no planning mapping. Their S&W sits outside every function until a user maps them.", suggestedValue: Math.round((r0?.values[fp[2]?.key] || 0) * 1.0) },
      { id: "hcc-anom-2", rowId: "hcc-ga", periodKey: fp[4]?.key || "", severity: "MEDIUM", description: "A G&A cost center moved to a new regional rollup in Adaptive but not in Snowcast. Apply the change with the Excel template upload.", suggestedValue: Math.round((r1?.values[fp[4]?.key] || 0) * 1.0) },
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
