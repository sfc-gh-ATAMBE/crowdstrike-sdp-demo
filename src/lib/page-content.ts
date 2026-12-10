// ═══════════════════════════════════════════════════════════════
// PAGE CONTENT — Industry-specific data for page components
// No "use client" directive — safe to import from anywhere.
//
// All text uses double-brace token placeholders replaced by Phase 4B (see manifest.json).
// Numeric values are defaults rewritten by Phase 4C.
// Pages import from here instead of hardcoding business data.
// ═══════════════════════════════════════════════════════════════

import type { AgentProposal } from "@/components/agent-panel";
import type { DetectedAnomaly } from "@/components/time-planning-grid";
import { CONFIG } from "@/lib/industry-config-data";

// ─── Revenue page: Agent proposals ──────────────────────────
// Cluster proposals apply proposed/current as a ratio to the matching format row.
export const REVENUE_PROPOSALS: AgentProposal[] = [
  // 4 cluster-level proposals
  { id: "r1", level: "cluster", dimensions: { "BU": "Next-Gen SIEM & Data", "Region": "Americas" }, metric: "Revenue (USD M)", current_value: 168, proposed_value: 176, confidence: 0.88, rationale: "Three Falcon Flex customers moved their SIEM data onto the platform in October, adding 14 TB/day of ingestion. Recognising that ARR ratably lifts Q4 SIEM revenue by 4.8%.", suggestion_type: { method: "PROBABILISTIC", model: "Cortex ML" }, status: "pending" },
  { id: "r2", level: "cluster", dimensions: { "BU": "Cloud Security", "Region": "EMEA" }, metric: "Revenue (USD M)", current_value: 61, proposed_value: 63, confidence: 0.82, rationale: "Two pan-EU telecom renewals expanded Cloud Security coverage to container workloads at renewal. Raise the Q4 forecast by 3.3%.", suggestion_type: { method: "PROBABILISTIC", model: "Cortex ML" }, status: "pending" },
  { id: "r3", level: "cluster", dimensions: { "BU": "Endpoint & Core Platform", "Region": "APJ" }, metric: "Revenue (USD M)", current_value: 92, proposed_value: 90, confidence: 0.79, rationale: "A Japanese electronics customer converted its endpoint modules to Falcon Flex with a later start date. Q4 recognised revenue moves 2.2% into Q1.", suggestion_type: { method: "DETERMINISTIC" }, status: "pending" },
  { id: "r4", level: "cluster", dimensions: { "BU": "Professional Services", "Region": "Americas" }, metric: "Revenue (USD M)", current_value: 58, proposed_value: 55, confidence: 0.85, rationale: "Incident response retainers are being drawn down more slowly than planned in Q3. Lower Q4 services revenue by 5%.", suggestion_type: { method: "HEURISTIC" }, status: "pending" },
  // 11 cell-level proposals
  { id: "c1", level: "leaf", dimensions: { "BU": "Next-Gen SIEM & Data", "Product": "Falcon Flex", "Entity": "CrowdStrike, Inc. (US)" }, metric: "Subscription Customers", current_value: 4210, proposed_value: 4330, confidence: 0.86, rationale: "SIEM attach on Flex renewals is 31% this quarter against 26% planned. Add 120 customers to the December count.", suggestion_type: { method: "PROBABILISTIC", model: "Cortex ML" }, status: "pending" },
  { id: "c2", level: "leaf", dimensions: { "BU": "Cloud Security", "Product": "Module Subscription", "Entity": "CrowdStrike Ireland Ltd" }, metric: "ARR per Customer", current_value: 6900, proposed_value: 7080, confidence: 0.78, rationale: "EMEA Cloud Security deals now include runtime protection by default, raising average ARR per customer 2.6%.", suggestion_type: { method: "DETERMINISTIC" }, status: "pending" },
  { id: "c3", level: "leaf", dimensions: { "BU": "Next-Gen Identity", "Product": "Falcon Flex", "Channel": "Direct" }, metric: "ARR per Customer", current_value: 5200, proposed_value: 5360, confidence: 0.83, rationale: "Identity module draw-downs inside Flex commitments are up after the Falcon Shield consolidation. Raise ARR per customer 3.1%.", suggestion_type: { method: "PROBABILISTIC", model: "Cortex ML" }, status: "pending" },
  { id: "c4", level: "leaf", dimensions: { "BU": "Endpoint & Core Platform", "Product": "Falcon Go (SMB)", "Entity": "CrowdStrike, Inc. (US)" }, metric: "Subscription Customers", current_value: 9800, proposed_value: 9640, confidence: 0.74, rationale: "SMB logo churn is 1.4% a month against 1.1% planned. Lower the Falcon Go customer count by 160.", suggestion_type: { method: "HEURISTIC" }, status: "pending" },
  { id: "c5", level: "leaf", dimensions: { "BU": "Exposure Management & IT", "Product": "Falcon Complete (MDR)", "Entity": "CrowdStrike UK Ltd" }, metric: "Subscription Customers", current_value: 610, proposed_value: 632, confidence: 0.77, rationale: "Two MSSP partners rolled Falcon Complete into their managed offering for UK public sector. Add 22 customers.", suggestion_type: { method: "PROBABILISTIC", model: "Cortex ML" }, status: "pending" },
  { id: "c6", level: "leaf", dimensions: { "BU": "Cloud Security", "Product": "Falcon Flex", "Entity": "CrowdStrike Japan G.K." }, metric: "ARR per Customer", current_value: 7400, proposed_value: 7210, confidence: 0.72, rationale: "Yen-denominated contracts renewed at local-currency parity. At plan rates USD ARR per customer is 2.6% lower.", suggestion_type: { method: "DETERMINISTIC" }, status: "pending" },
  { id: "c7", level: "leaf", dimensions: { "BU": "Next-Gen SIEM & Data", "Product": "Module Subscription", "Entity": "CrowdStrike Ireland Ltd" }, metric: "Subscription Customers", current_value: 760, proposed_value: 795, confidence: 0.80, rationale: "Legacy SIEM end-of-life notices in Germany and the Nordics are pulling displacement deals into Q4.", suggestion_type: { method: "PROBABILISTIC", model: "Cortex ML" }, status: "pending" },
  { id: "c8", level: "leaf", dimensions: { "BU": "Professional Services", "Product": "Incident Response & Services", "Entity": "CrowdStrike, Inc. (US)" }, metric: "Billable Engagements", current_value: 1040, proposed_value: 990, confidence: 0.81, rationale: "Retainer conversions to Falcon Complete reduce stand-alone IR engagements. Lower engagements by 5%.", suggestion_type: { method: "HEURISTIC" }, status: "pending" },
  { id: "c9", level: "leaf", dimensions: { "BU": "Endpoint & Core Platform", "Product": "Falcon Flex", "Entity": "CrowdStrike Australia Pty" }, metric: "ARR per Customer", current_value: 8100, proposed_value: 8350, confidence: 0.76, rationale: "Two Australian banks re-upped Flex at 1.8x their original commitment in October.", suggestion_type: { method: "DETERMINISTIC" }, status: "pending" },
  { id: "c10", level: "leaf", dimensions: { "BU": "Next-Gen Identity", "Product": "Module Subscription", "Channel": "Cloud Marketplaces" }, metric: "Subscription Customers", current_value: 1320, proposed_value: 1380, confidence: 0.73, rationale: "Private offers through AWS and Azure marketplaces are drawing down committed cloud spend. Add 60 identity customers.", suggestion_type: { method: "PROBABILISTIC", model: "Cortex ML" }, status: "pending" },
  { id: "c11", level: "leaf", dimensions: { "BU": "Exposure Management & IT", "Product": "Falcon Flex", "Channel": "Channel Partners & MSSP" }, metric: "Subscription Customers", current_value: 2050, proposed_value: 2110, confidence: 0.79, rationale: "Exposure management attach on partner-led Flex deals is 4 points above plan this quarter.", suggestion_type: { method: "PROBABILISTIC", model: "Cortex ML" }, status: "pending" },
];

// ─── Revenue page: Anomaly templates ────────────────────────
// rowId must match "rev-{BU_NAME}" pattern from the revenue grid.
// suggestedValue is relative to the format's monthly plan baseline (PxQ × seasonality).
function monthlyBase(bu: string, periodKey: string): number {
  const pxq = CONFIG.pxqData[bu];
  if (!pxq || !periodKey) return 0;
  const monthIdx = parseInt(periodKey.slice(5)) - 1;
  return pxq.monthlyVolume * pxq.unitPrice * (pxq.seasonality[monthIdx] || 1.0);
}

export function getRevenueAnomalies(periods: { key: string; isActual: boolean }[]): DetectedAnomaly[] {
  const fp = periods.filter(p => !p.isActual);
  const k1 = fp[1]?.key || "", k2 = fp[1]?.key || "", k3 = fp[2]?.key || "";
  return [
    { id: "anom-rev-1", rowId: `rev-Endpoint & Core Platform`, periodKey: fp[1]?.key || "", severity: "HIGH", description: "Endpoint revenue drops 3.9% versus the ratable run-rate: a Flex conversion moved the start date of 41 contracts but the revenue schedule was not regenerated.", suggestedValue: 345000000 },
    { id: "anom-rev-2", rowId: `rev-Cloud Security`, periodKey: fp[1]?.key || "", severity: "MEDIUM", description: "Cloud Security revenue spikes 4.4% this month: a marketplace private offer was recognised upfront instead of ratably.", suggestedValue: 275000000 },
    { id: "anom-rev-3", rowId: `rev-Next-Gen Identity`, periodKey: fp[2]?.key || "", severity: "MEDIUM", description: "Identity revenue is 2.8% below trend: Falcon Shield ARR was moved from Cloud Security to Identity, but last quarter was not restated.", suggestedValue: 210000000 },
  ];
}

// ─── Revenue page: AI signal text per BU ────────────────────
export const REVENUE_AI_SIGNAL_TEXT: Record<string, string> = {
  "Endpoint & Core Platform": "Endpoint ARR grows 15% as Falcon Flex conversions shift module purchases into platform commitments; gross retention holds at 97%.",
  "Cloud Security": "Cloud Security ARR up 34% year on year, led by runtime protection and cloud-native displacement in EMEA.",
  "Next-Gen Identity": "Next-Gen Identity ARR up 33%; attach on new Flex commitments reached 44% in Q3.",
};

// ─── Revenue page: Agent panel display name ─────────────────
export const REVENUE_AGENT_NAME = "ARR & Revenue Copilot";

// ─── Report: Product line account names ─────────────────────
// Used by report-mock.ts for the IS product-line breakdown
export const REPORT_PRODUCT_LINES = [
  { code: "1110", name: "Endpoint & Core Platform" },
  { code: "1120", name: "Cloud Security" },
  { code: "1130", name: "Next-Gen Identity" },
  { code: "1140", name: "Next-Gen SIEM & Data" },
  { code: "1150", name: "Exposure Management & IT" },
  { code: "1160", name: "Professional Services" },
];

// ─── Site names (used across COGS, CapEx, HC, OpEx pages) ───
export const SITE_1 = "Austin, TX (HQ)";
export const SITE_2 = "Cork, Ireland";
export const SITE_3 = "Pune, India";

// ─── Consolidation: IC trade flow descriptions ──────────────
export const IC_TRADE_DESCRIPTIONS: Record<string, string> = Object.fromEntries(
  (CONFIG.intercompany?.flows || []).map(f => [`${f.fromEntity}→${f.toEntity}`, f.description])
);

// ─── Audit page: sample dimension values ────────────────────
export const AUDIT_SAMPLE_BU_2 = "Cloud Security";
export const AUDIT_SAMPLE_REASONS = [
  "October ARR snapshot loaded from CRM bookings and renewals",
  "Plan FX rates set for the Q3 Forecast version",
  "Hiring plan updated from approved requisitions",
  "Adaptive reconciliation variance cleared after Japan rate fix",
  "Version locked by FP&A after Q3 review",
  "Cost-center remap from the shared dimension table",
];

// ─── Talk to my data (Analyst page + /api/analyst) ──────────────
// Grounded Q&A shared by the analyst page (static Pages build) and /api/analyst.
// Template defaults are derived from CONFIG; Phase 4C replaces ANALYST_SUGGESTIONS /
// ANALYST_ANSWERS with the customer TTMD questions (figures from the seeded DB / RPT_* tables).
export interface AnalystAnswer {
  narrative: string;
  highlights?: { label: string; value: string; delta?: string; direction?: "up" | "down" | "neutral" }[];
  table?: { headers: string[]; rows: string[][] } | null;
  chartType?: "bar" | "line" | null;
  chartData?: { label: string; value: number }[] | null;
  sql?: string;
  followUps?: string[];
}

const _AF = CONFIG.financials;
const _ACUR = CONFIG.currency.code;
const _AQF = _AF.versionMultipliers["reforecast-q3"] ?? 1;
const _ABUS = CONFIG.dimensions.secondary.values;
const _AENTS = CONFIG.dimensions.primary.values;
const _ABU_L = CONFIG.dimensions.secondary.label;
const _AENT_L = CONFIG.dimensions.primary.label;
const _AREV_L = (CONFIG.coa.is.find(a => a.id === "rev")?.label ?? "Revenue").replace(/^Total /, "");
const _Abig = _AF.baseRevenue >= 5e9;
const _Afm = (v: number) => _Abig ? `${_ACUR} ${(v / 1e9).toFixed(2)}B` : `${_ACUR} ${(v / 1e6).toFixed(1)}M`;
const _Asc = (v: number) => Math.round(v / (_Abig ? 1e7 : 1e4)) / 100;
const _AbuFc = (bu: string) => (_AF.buRevenues[bu] || 0) * (_AQF + (_AF.buGrowthDeltas[bu]?.["reforecast-q3"] || 0));
const _AROWS = _ABUS.map(bu => ({ bu, bud: _AF.buRevenues[bu] || 0, fc: _AbuFc(bu), cm: 1 - (_AF.buCogsPct[bu] ?? _AF.aopCogsPct) }));
const _ATOT_B = _AROWS.reduce((s, r) => s + r.bud, 0);
const _ATOT_F = _AROWS.reduce((s, r) => s + r.fc, 0);
const _Apct = (a: number, b: number) => `${a >= b ? "+" : "−"}${Math.abs(b ? (a / b - 1) * 100 : 0).toFixed(1)}%`;
const _AENT_ROWS = _AENTS.map(e => ({ e, rev: _ABUS.reduce((s, bu) => s + _AbuFc(bu) * (_AF.buEntityShares[bu]?.[e] || 0), 0) }));
const _AFY = CONFIG.fiscalYear.currentYear;

export const ANALYST_SUGGESTIONS = [
  `Where does the FY${_AFY} Q3 Forecast land versus budget by ${_ABU_L.toLowerCase()}?`,
  `What is ${_AREV_L.toLowerCase()} by ${_AENT_L.toLowerCase()} in the Q3 Forecast?`,
  `Which ${_ABU_L.toLowerCase()} has the highest contribution margin?`,
  "What are the top risks to the full-year landing?",
];

export const ANALYST_ANSWERS: { match: RegExp; answer: AnalystAnswer }[] = [
  {
    match: /(q3 forecast|landing|land).*(budget)|vs budget|versus budget/i,
    answer: {
      narrative: `The Q3 Forecast lands FY${_AFY} ${_AREV_L.toLowerCase()} at ${_Afm(_ATOT_F)} against a ${_Afm(_ATOT_B)} budget (${_Apct(_ATOT_F, _ATOT_B)}).`,
      highlights: [
        { label: `${_AREV_L} (Q3F)`, value: _Afm(_ATOT_F), delta: `${_Apct(_ATOT_F, _ATOT_B)} vs budget`, direction: _ATOT_F >= _ATOT_B ? "up" : "down" },
        { label: "Budget", value: _Afm(_ATOT_B) },
      ],
      table: { headers: [_ABU_L, "Q3 Forecast", "Budget", "Var %"], rows: _AROWS.map(r => [r.bu, _Afm(r.fc), _Afm(r.bud), _Apct(r.fc, r.bud)]) },
      chartType: "bar",
      chartData: _AROWS.map(r => ({ label: r.bu, value: _Asc(r.fc) })),
      sql: `SELECT ${_ABU_L.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}, SUM(FORECAST) AS Q3_FORECAST, SUM(BUDGET) AS BUDGET\nFROM AI_FDE.SDP_CRWD.V_PLAN_COMPOSED\nWHERE FISCAL_YEAR = ${_AFY} AND ACCOUNT_ID = 'rev'\nGROUP BY 1 ORDER BY 2 DESC;`,
      followUps: analystFollowUps(0),
    },
  },
  {
    match: /(by entity|by country|legal entit)|entity/i,
    answer: {
      narrative: `${_AENT_ROWS.slice().sort((a, b) => b.rev - a.rev)[0]?.e ?? "The largest entity"} carries the largest share of the Q3 Forecast.`,
      table: { headers: [_AENT_L, "Q3 Forecast", "Share %"], rows: _AENT_ROWS.map(r => [r.e, _Afm(r.rev), `${(_ATOT_F ? r.rev / _ATOT_F * 100 : 0).toFixed(1)}%`]) },
      chartType: "bar",
      chartData: _AENT_ROWS.map(r => ({ label: r.e, value: _Asc(r.rev) })),
      followUps: analystFollowUps(1),
    },
  },
  {
    match: /margin|profitab/i,
    answer: {
      narrative: `Contribution margin by ${_ABU_L.toLowerCase()} in the budget ranges from ${(Math.min(..._AROWS.map(r => r.cm)) * 100).toFixed(0)}% to ${(Math.max(..._AROWS.map(r => r.cm)) * 100).toFixed(0)}%.`,
      chartType: "bar",
      chartData: _AROWS.map(r => ({ label: r.bu, value: Math.round(r.cm * 1000) / 10 })),
      followUps: analystFollowUps(2),
    },
  },
];

function analystFollowUps(skip: number): string[] {
  return ANALYST_SUGGESTIONS.filter((_, i) => i !== skip).slice(0, 3);
}

export const ANALYST_FALLBACK: AnalystAnswer = {
  narrative: `I can answer questions on the ${CONFIG.company.short} P&L, budget vs actual and the Q3 Forecast from the finance semantic view. Try one of the suggested questions.`,
  followUps: ANALYST_SUGGESTIONS.slice(0, 3),
};

export function matchAnalystAnswer(question: string): AnalystAnswer | null {
  for (const qa of ANALYST_ANSWERS) if (qa.match.test(question)) return qa.answer;
  return null;
}
