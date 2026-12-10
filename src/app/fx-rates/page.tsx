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

const MODULE_SLUG = "/fx-rates";
const MODULE_TITLE = "FX Rates & Currency Toggle";
const MODULE_SUBTITLE = "Entity-to-local-currency mapping, Bloomberg forward curves versioned with each forecast, and a %-toggle per currency for sensitivity and scenario planning";
const MODULE_AGENT_NAME = "Cortex FX Agent";
const MODULE_PHASE_NAME = "Forecast FX";

// Row definitions: each row generates a time series across all periods
const MODULE_ROWS: Array<{ id: string; label: string; baseValue: number; seasonality: number[]; aiRationale: string }> = [
  { id: "fxr-gbp", label: "CrowdStrike UK Ltd — GBP expense in USD", baseValue: 10_416_667, seasonality: [1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000], aiRationale: "The UK entity maps to GBP in the entity-to-local-currency master table maintained by Strategic Finance. £100M a year of expense at the 1.25 Bloomberg forward rate is $125.0M. With the GBP toggle at +5% the scenario rate is 1.3125 and the same expense is $131.25M — $6.25M more." },
  { id: "fxr-eur", label: "CrowdStrike Ireland Ltd — EUR expense in USD", baseValue: 14_200_000, seasonality: [1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000], aiRationale: "Ireland maps to EUR. The base rate comes from the Bloomberg forward curve loaded for this forecast; the prior forecast's curve is kept as a separate version for comparison." },
  { id: "fxr-jpy", label: "CrowdStrike Japan G.K. — JPY expense in USD", baseValue: 5_100_000, seasonality: [1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000], aiRationale: "Japan maps to JPY. A weaker yen on the forward curve lowers the USD cost of the Japan entity; the toggle lets the team model a management view that differs from the forward rate." },
  { id: "fxr-inr", label: "CrowdStrike India Pvt Ltd — INR expense in USD", baseValue: 9_300_000, seasonality: [1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000], aiRationale: "India maps to INR and carries most of the R&D services cost outside the US. The forward curve implies gradual INR depreciation, which reduces the USD cost each year." },
  { id: "fxr-aud", label: "CrowdStrike Australia Pty — AUD expense in USD", baseValue: 4_200_000, seasonality: [1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000,1.000], aiRationale: "Australia maps to AUD. A new entity would need a row in the mapping table before its expense can be translated." },
  { id: "fxr-usd", label: "CrowdStrike, Inc. (US) — USD expense", baseValue: 236_000_000, seasonality: [1.060,0.950,1.000,0.980,1.000,1.010,0.970,0.960,1.030,1.010,1.000,1.040], aiRationale: "The US entity is already in USD, so the toggle does not apply. In the LRP, cost per head and expense arrive from Adaptive in USD with entity-level location premiums." },
];

const MODULE_KPIS: Array<{ label: string; value: string; delta: number; sparkData: number[]; calc?: "stock" | "annual" }> = [
  { label: "GBP Base Rate (forward)", value: "1.2500", delta: 0.0, sparkData: [1.27,1.26,1.26,1.25,1.25,1.25] },
  { label: "GBP Scenario Rate (+5%)", value: "1.3125", delta: 5.0, sparkData: [1.25,1.25,1.3125,1.3125,1.3125,1.3125] },
  { label: "UK Expense Impact of Toggle", value: "+$6.25M", delta: 5.0, sparkData: [0,0,6.25,6.25,6.25,6.25] },
  { label: "All-Entity Expense in USD (last 7 actual months)", value: "", delta: -0.4, sparkData: [1.96,1.95,1.95,1.94,1.95,1.95], calc: "annual" },
];

const MODULE_CHART_SERIES: string[] = ["CrowdStrike UK Ltd — GBP expense in USD", "CrowdStrike Ireland Ltd — EUR expense in USD", "CrowdStrike Japan G.K. — JPY expense in USD", "CrowdStrike India Pvt Ltd — INR expense in USD", "CrowdStrike Australia Pty — AUD expense in USD", "CrowdStrike, Inc. (US) — USD expense"];
const MODULE_CHART_DEFAULT: ChartType = "bar" as ChartType;

const MODULE_INSIGHT = `Each legal entity maps to its local operating currency in a master table that Strategic Finance maintains in SnowPlan and updates when an entity is added. Base rates come from Bloomberg forward curves, loaded with each new forecast; earlier curves are kept as versions for comparison. A toggle per currency moves the rate by a user-defined percentage for sensitivity analysis, scenario planning, or a management view that differs from the forward curve. Example: £100,000 of UK expense at 1.25 is $125,000; with GBP +5% the rate is 1.3125 and the cost is $131,250, $6,250 more. In the LRP, entity is a way to allocate USD rather than a local-currency ledger, and the balance sheet is one consolidated annual USD statement, so no CTA arises. In-year, Adaptive rates are updated by hand each month from the OANDA report accounting sends, and Snowcast is building a similar FX rates sheet.`;
const MODULE_RECOMMENDATION = `Load the new Bloomberg curves as the base for this forecast and keep the GBP +5% toggle as a named scenario (+$6.25M of UK expense); the previous curve version stays for comparison.`;

// ─── AI PROPOSALS ─────────────────────────────────────────────
const MODULE_PROPOSALS: AgentProposal[] = [
  { id: "fxr-p1", level: "cluster", dimensions: {"Currency": "CrowdStrike UK Ltd — GBP expense in USD"}, metric: "GBP Toggle (%)", current_value: 0, proposed_value: 5, confidence: 0.60, rationale: "Management expects sterling to strengthen against the forward curve. Setting the GBP toggle to +5% moves the scenario rate from 1.25 to 1.3125 and raises UK expense from $125.0M to $131.25M a year (+$6.25M). The base forecast stays on the Bloomberg curve; the toggle is a scenario on top.", status: "pending" },
  { id: "fxr-p2", level: "cluster", dimensions: {"Currency": "CrowdStrike Ireland Ltd — EUR expense in USD"}, metric: "EUR Forward Curve Version", current_value: 1, proposed_value: 2, confidence: 0.82, rationale: "Strategic Finance loaded the new Bloomberg forward curves for this forecast. Switch the EUR base to the new curve version; the previous curve stays versioned so the two forecasts can be compared on their own rates.", status: "pending" },
  { id: "fxr-p3", level: "leaf", dimensions: {"Currency": "CrowdStrike India Pvt Ltd — INR expense in USD"}, metric: "INR Toggle (%)", current_value: 0, proposed_value: -3, confidence: 0.55, rationale: "A −3% INR sensitivity shows how much of the India R&D cost saving depends on the forward curve: about $3.3M a year. Use it as a sensitivity, not as the base case.", status: "pending" },
];

// Tab definitions
const TABS = [
  { value: "summary" as const, label: "USD Expense by Currency" },
  { value: "detail" as const, label: "Currency Breakdown" },
  { value: "trend" as const, label: "FX Trend" },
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
    const r0 = rows.find(r => r.id === "fxr-gbp");
    const r1 = rows.find(r => r.id === "fxr-aud");
    return [
      { id: "fxr-anom-1", rowId: "fxr-gbp", periodKey: fp[2]?.key || "", severity: "MEDIUM", description: "UK expense uses the previous forecast's GBP forward curve for this period. Switch to the curve version loaded for the current forecast.", suggestedValue: Math.round((r0?.values[fp[2]?.key] || 0) * 1.01) },
      { id: "fxr-anom-2", rowId: "fxr-aud", periodKey: fp[4]?.key || "", severity: "LOW", description: "A new Australian cost center appears in the P&L without a currency mapping check. Confirm the entity row in the entity-to-local-currency table.", suggestedValue: Math.round((r1?.values[fp[4]?.key] || 0) * 1.0) },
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
