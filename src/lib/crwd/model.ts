// ═══════════════════════════════════════════════════════════════
// CROWDSTRIKE FINANCE MODEL — deterministic, fiscal periods (FY ends Jan 31)
//
// Public anchors (CrowdStrike FY2026 10-K / Q4 FY26 release, FY27 guidance):
//   ending ARR FY26 $5.25B (+24%); net new ARR FY26 $1.01B; Q4 NNARR $330.7M
//   Falcon Flex ARR $1.69B; revenue FY26 $4.81B; FCF $1.24B; OCF $1.61B
//   cash $5.23B; long-term debt $745.5M
//   FY27 guidance: revenue $5.87–5.93B, ending ARR $6.47–6.52B,
//   non-GAAP operating income $1.42–1.46B
// Everything else is SYNTHETIC. The same functions generate the Snowflake
// seed (db/70_crowdstrike.sql) so the UI and AI_FDE.SDP_CRWD.CS_* agree.
// Current state: FY27 Q3 closed (Oct 31, 2026); Q4 is forecast.
// ═══════════════════════════════════════════════════════════════

export const CATEGORIES = [
  "Endpoint & Core Platform",
  "Cloud Security",
  "Next-Gen Identity",
  "Next-Gen SIEM & Data",
  "Exposure Management & IT",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const ENTITIES = [
  { id: "US", name: "CrowdStrike, Inc. (US)", ccy: "USD", share: 0.67 },
  { id: "IE", name: "CrowdStrike Ireland Ltd", ccy: "EUR", share: 0.15 },
  { id: "UK", name: "CrowdStrike UK Ltd", ccy: "GBP", share: 0.06 },
  { id: "JP", name: "CrowdStrike Japan G.K.", ccy: "JPY", share: 0.05 },
  { id: "AU", name: "CrowdStrike Australia Pty", ccy: "AUD", share: 0.04 },
  { id: "IN", name: "CrowdStrike India Pvt Ltd", ccy: "INR", share: 0.03 },
] as const;

const r2 = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

// Fiscal quarters (FY27 Q1 = Feb–Apr 2026). Q4 FY26 is the last actual year-end.
export const QUARTERS = ["Q1 FY26", "Q2 FY26", "Q3 FY26", "Q4 FY26", "Q1 FY27", "Q2 FY27", "Q3 FY27", "Q4 FY27"] as const;
export const CLOSED_QUARTERS = 7; // through Q3 FY27
export const CURRENT_LABEL = "Q3 FY27 close (Oct 31, 2026)";

// ─── ARR waterfall ($M) ────────────────────────────────────────
// Category ending ARR at Q4 FY26 sums to $5,250M. Net new ARR by quarter sums to
// $1,010M in FY26 (Q4 = $330.7M) and to $1,232M in FY27 (Q4 forecast).
const ARR_END_FY26: Record<Category, number> = {
  "Endpoint & Core Platform": 3_050,
  "Cloud Security": 815,
  "Next-Gen Identity": 470,
  "Next-Gen SIEM & Data": 520,
  "Exposure Management & IT": 395,
};
const NNARR_Q: number[] = [193.6, 220.6, 265.1, 330.7, 241.0, 268.0, 298.0, 425.0];
const CAT_MIX_FY27: Record<Category, number> = {
  "Endpoint & Core Platform": 0.34, "Cloud Security": 0.19, "Next-Gen Identity": 0.13, "Next-Gen SIEM & Data": 0.24, "Exposure Management & IT": 0.10,
};
const CAT_MIX_FY26: Record<Category, number> = {
  "Endpoint & Core Platform": 0.40, "Cloud Security": 0.20, "Next-Gen Identity": 0.12, "Next-Gen SIEM & Data": 0.19, "Exposure Management & IT": 0.09,
};
export const PLAN_NNARR_FY27 = 1_250; // budget

export interface ArrRow { quarter: string; category: Category; closed: boolean; opening: number; newLogo: number; expansion: number; contraction: number; churn: number; netNew: number; ending: number; flexEnding: number }
let _arr: ArrRow[] | null = null;
export function arrWaterfall(): ArrRow[] {
  if (_arr) return _arr;
  const out: ArrRow[] = [];
  // back into FY26 opening by category
  const open: Record<string, number> = {};
  for (const c of CATEGORIES) open[c] = ARR_END_FY26[c] - NNARR_Q.slice(0, 4).reduce((s, n) => s + n * CAT_MIX_FY26[c], 0);
  QUARTERS.forEach((q, qi) => {
    for (const c of CATEGORIES) {
      const mix = qi < 4 ? CAT_MIX_FY26[c] : CAT_MIX_FY27[c];
      const net = NNARR_Q[qi] * mix;
      const opening = open[c];
      const gross = opening * 0.03 / 4; // ~97% gross retention annualised
      const churn = gross * 0.45, contraction = gross * 0.55;
      const expansion = (net + gross) * 0.58;
      const newLogo = net + gross - expansion;
      const ending = opening + net;
      const flexShare = Math.min(0.62, 0.19 + qi * 0.045) * (c === "Endpoint & Core Platform" ? 1.05 : 0.95);
      out.push({ quarter: q, category: c, closed: qi < CLOSED_QUARTERS, opening: r2(opening), newLogo: r2(newLogo), expansion: r2(expansion), contraction: r2(-contraction), churn: r2(-churn), netNew: r2(net), ending: r2(ending), flexEnding: r2(ending * flexShare) });
      open[c] = ending;
    }
  });
  _arr = out;
  return out;
}
export function arrTotals() {
  return QUARTERS.map((q, qi) => {
    const rows = arrWaterfall().filter(r => r.quarter === q);
    const s = (k: keyof ArrRow) => rows.reduce((a, r) => a + (r[k] as number), 0);
    return { quarter: q, closed: qi < CLOSED_QUARTERS, opening: r2(s("opening")), newLogo: r2(s("newLogo")), expansion: r2(s("expansion")), contraction: r2(s("contraction")), churn: r2(s("churn")), netNew: r2(s("netNew")), ending: r2(s("ending")), flexEnding: r2(s("flexEnding")) };
  });
}
// Subscription revenue = average ARR in the quarter / 4 × recognition factor; services on top.
export function revenueByQuarter() {
  const t = arrTotals();
  return t.map((q, i) => {
    const sub = (q.opening + q.ending) / 2 / 4 * 0.958;
    const ps = i < 4 ? 77 + i * 2 : 81 + (i - 4) * 1.5;
    return { quarter: q.quarter, closed: q.closed, subscription: r2(sub), services: r2(ps), total: r2(sub + ps) };
  });
}

// ─── Adaptive migration & load (FY27 Q3 Forecast P&L by entity, $M) ─────
export interface ReconRow { entity: string; account: string; snowflake: number; adaptive: number; variance: number; status: "Tied" | "Investigate" | "Out of tolerance"; note: string }
const RECON_ACCOUNTS = ["Subscription Revenue", "Professional Services Revenue", "Cost of Revenue", "Sales & Marketing", "Research & Development", "General & Administrative"];
const ACCOUNT_SHARE = [0.951, 0.049, -0.215, -0.31, -0.165, -0.066];
export function reconciliation(): ReconRow[] {
  const rev = 5_910;
  const out: ReconRow[] = [];
  for (const e of ENTITIES) {
    RECON_ACCOUNTS.forEach((a, i) => {
      const sf = r2(rev * e.share * ACCOUNT_SHARE[i]);
      let diff = 0, note = "Loaded via modeled-sheet import; formulas off on loaded accounts";
      if (e.id === "JP" && i === 0) { diff = 0.21; note = "Adaptive translated at Q2 plan rate (JPY 148.0) instead of Q3 plan rate (JPY 151.5)"; }
      if (e.id === "JP" && i === 3) { diff = -0.07; note = "Same plan-rate issue on JPY S&M"; }
      if (e.id === "IN" && i === 4) { diff = 0.12; note = "Cost center 6140 created in Snowflake on Oct 28; not yet in Adaptive dimension"; }
      if (e.id === "US" && i === 2) { diff = 0.03; note = "Rounding on cloud cost allocation (within tolerance)"; }
      const status = Math.abs(diff) >= 0.05 ? "Out of tolerance" : Math.abs(diff) > 0 ? "Investigate" : "Tied";
      out.push({ entity: e.name, account: a, snowflake: sf, adaptive: r2(sf + diff, 2), variance: r2(diff, 2), status: diff === 0 ? "Tied" : status as ReconRow["status"], note });
    });
  }
  return out;
}
export const LOAD_LOG = [
  { run: "LD-1031-01", started: "2026-10-31 06:00 PT", target: "Adaptive — Q3 Forecast (Plan)", importType: "Modeled sheet, replace", rows: 41_280, durationSec: 312, result: "Success", check: "Row count and control totals by entity match" },
  { run: "LD-1031-02", started: "2026-10-31 06:06 PT", target: "Adaptive — Actuals (Oct)", importType: "Standard sheet, replace", rows: 18_640, durationSec: 141, result: "Success", check: "GL trial balance ties to the cent" },
  { run: "LD-1101-01", started: "2026-11-01 06:00 PT", target: "Adaptive — Headcount (Q3 Forecast)", importType: "Cube sheet, append", rows: 11_920, durationSec: 96, result: "Warning", check: "1 cost center missing in Adaptive (6140)" },
  { run: "LD-1102-01", started: "2026-11-02 06:00 PT", target: "Adaptive — FX plan rates", importType: "Standard sheet, replace", rows: 72, durationSec: 8, result: "Success", check: "Rates match FX version table" },
];
export const MIGRATION_PLAN = [
  { phase: "1. Parallel run", scope: "Snowflake plans opex and headcount; results loaded into Adaptive nightly", status: "Live", exit: "3 closes tied within $0.5M" },
  { phase: "2. Snowflake as system of record", scope: "Three-statement, cash and FX move to Snowflake; Adaptive is reporting only", status: "In progress", exit: "Q4 FY27 forecast run end to end in Snowflake" },
  { phase: "3. Retire Adaptive", scope: "Board pack and BvA from Snowflake; Adaptive licences not renewed", status: "Planned", exit: "FY28 budget built in Snowflake" },
];

// ─── Three-statement by entity with iterative interest on cash ───────
export interface EntityStatement { entity: string; ccy: string; revenue: number; ebit: number; interestIncome: number; netIncome: number; openingCash: number; cfo: number; capex: number; fcf: number; closingCash: number; iterations: number }
const INTEREST_RATE = 0.043; // annual yield on cash and investments
export function threeStatement(): { entities: EntityStatement[]; iterations: { pass: number; interest: number; closingCash: number; delta: number }[] } {
  const rev = 5_910, ebitMargin = 0.244, tax = 0.17, capexPct = 0.078, wcPct = 0.045;
  const openingCash = 5_230;
  // Consolidated solve: interest on average cash ⇄ net income ⇄ closing cash
  const iters: { pass: number; interest: number; closingCash: number; delta: number }[] = [];
  let interest = 0, closing = openingCash, prev = 0;
  for (let pass = 1; pass <= 8; pass++) {
    const ni = (rev * ebitMargin + interest - 30) * (1 - tax);
    const cfo = ni + rev * 0.041 + rev * wcPct; // D&A + deferred revenue / working capital
    closing = openingCash + cfo - rev * capexPct - 400; // 400 = buybacks & other financing
    const next = INTEREST_RATE * (openingCash + closing) / 2;
    iters.push({ pass, interest: r2(next, 3), closingCash: r2(closing, 3), delta: r2(Math.abs(next - interest), 4) });
    prev = interest; interest = next;
    if (Math.abs(interest - prev) < 0.001) break;
  }
  const entities = ENTITIES.map(e => {
    const er = rev * e.share, ebit = er * (ebitMargin + (e.id === "IE" ? 0.06 : e.id === "IN" ? -0.15 : 0));
    const ii = interest * e.share, ni = (ebit + ii - 30 * e.share) * (1 - tax);
    const cfo = ni + er * 0.041 + er * wcPct, cx = er * capexPct, oc = openingCash * e.share;
    return { entity: e.name, ccy: e.ccy, revenue: r2(er), ebit: r2(ebit), interestIncome: r2(ii), netIncome: r2(ni), openingCash: r2(oc), cfo: r2(cfo), capex: r2(-cx), fcf: r2(cfo - cx), closingCash: r2(oc + cfo - cx - 400 * e.share), iterations: iters.length };
  });
  return { entities, iterations: iters };
}

// ─── FX: rates by version, translation, CTA ───────────────────
export const FX_RATES = [ // units of local currency per USD
  { ccy: "EUR", budget: 0.920, q3Plan: 0.905, avgYtd: 0.902, closing: 0.894, historical: 0.931 },
  { ccy: "GBP", budget: 0.780, q3Plan: 0.770, avgYtd: 0.768, closing: 0.762, historical: 0.802 },
  { ccy: "JPY", budget: 148.0, q3Plan: 151.5, avgYtd: 150.2, closing: 156.8, historical: 141.0 },
  { ccy: "AUD", budget: 1.520, q3Plan: 1.540, avgYtd: 1.535, closing: 1.552, historical: 1.468 },
  { ccy: "INR", budget: 84.5, q3Plan: 86.0, avgYtd: 85.7, closing: 87.3, historical: 82.1 },
];
export interface FxEntity { entity: string; ccy: string; localRevenue: number; usdAtBudget: number; usdAtAverage: number; fxImpact: number; netAssetsLocal: number; cta: number }
export function fxTranslation(): FxEntity[] {
  const rev = 5_910;
  return ENTITIES.filter(e => e.ccy !== "USD").map(e => {
    const fx = FX_RATES.find(f => f.ccy === e.ccy)!;
    const usd = rev * e.share * 0.75; // USD-denominated contracts excluded (25% of non-US billings)
    const local = usd * fx.avgYtd;
    const atBudget = local / fx.budget, atAvg = local / fx.avgYtd;
    const netAssetsUsdHist = 5_230 * e.share * 0.42;
    const netLocal = netAssetsUsdHist * fx.historical;
    const cta = netLocal / fx.closing - netAssetsUsdHist;
    return { entity: e.name, ccy: e.ccy, localRevenue: r2(local), usdAtBudget: r2(atBudget), usdAtAverage: r2(atAvg), fxImpact: r2(atAvg - atBudget), netAssetsLocal: r2(netLocal), cta: r2(cta) };
  });
}
export const TRANSLATION_RULES = [
  { item: "Income statement", rate: "Average rate for the period", note: "Plan versions use the plan rate fixed when the version was created" },
  { item: "Monetary assets & liabilities", rate: "Closing rate", note: "Remeasurement of non-functional balances goes to FX & Other" },
  { item: "Non-monetary assets & equity", rate: "Historical rate", note: "Difference to closing-rate net assets is CTA in AOCI" },
  { item: "Cash flow", rate: "Average rate", note: "Effect of exchange rates on cash shown separately" },
];

// ─── Versions, locks, audit trail, SOX controls ───────────────
export const VERSIONS = [
  { id: 1, name: "Actuals", type: "ACTUALS", fxPolicy: "Actual average / closing", lockedThrough: "Oct 2026 (Q3 close)", lockedBy: "Controller", lockedAt: "2026-11-06 17:40 PT", status: "Locked" },
  { id: 2, name: "Budget FY27", type: "TARGET", fxPolicy: "Budget rates (fixed at creation)", lockedThrough: "Full year", lockedBy: "Corporate FP&A", lockedAt: "2026-02-20 09:15 PT", status: "Locked" },
  { id: 3, name: "Q3 Forecast", type: "FORECAST", fxPolicy: "Q3 plan rates", lockedThrough: "Oct 2026 (actuals months)", lockedBy: "System (period close)", lockedAt: "2026-11-06 17:41 PT", status: "Open for Q4" },
  { id: 4, name: "FY28 Budget — Draft", type: "TARGET", fxPolicy: "FY28 budget rates", lockedThrough: "—", lockedBy: "—", lockedAt: "—", status: "Draft" },
];
export const AUDIT_TRAIL = [
  { ts: "2026-11-09 14:22", user: "fpa.analyst.3", version: "Q3 Forecast", entity: "CrowdStrike Japan G.K.", account: "Sales & Marketing", period: "Dec 2026", before: 4.21, after: 4.36, method: "Manual", reason: "Fal.Con Japan event moved to December" },
  { ts: "2026-11-09 11:05", user: "arr.agent", version: "Q3 Forecast", entity: "CrowdStrike, Inc. (US)", account: "Next-Gen SIEM ARR", period: "Jan 2027", before: 612.0, after: 626.5, method: "AI suggestion (approved)", reason: "SIEM displacement deals in late-stage pipeline" },
  { ts: "2026-11-08 16:40", user: "workforce.planner", version: "Q3 Forecast", entity: "CrowdStrike India Pvt Ltd", account: "R&D Headcount", period: "Jan 2027", before: 1_140, after: 1_180, method: "Import", reason: "Approved requisitions from Workday" },
  { ts: "2026-11-07 09:12", user: "fpa.lead", version: "Q3 Forecast", entity: "All", account: "FX plan rates", period: "Nov–Jan", before: 148.0, after: 151.5, method: "Manual", reason: "Q3 plan rates set (JPY)" },
  { ts: "2026-11-06 17:41", user: "system", version: "Q3 Forecast", entity: "All", account: "All", period: "Feb–Oct 2026", before: 0, after: 0, method: "Lock", reason: "Actuals months locked at period close" },
];
export const SOX_CONTROLS = [
  { id: "FPA-01", control: "Version lock enforced by row access policy; only Controller and Corporate FP&A roles can unlock", type: "Preventive", evidence: "Policy DDL + access history query", lastTested: "2026-11-06", result: "Effective" },
  { id: "FPA-02", control: "Every plan edit written to the audit table with before/after, user, method and reason", type: "Detective", evidence: "FACT_PLAN_ENTRY_HISTORY sample of 25 edits", lastTested: "2026-11-06", result: "Effective" },
  { id: "FPA-03", control: "SQL and formula changes go through Git pull request with reviewer approval", type: "Preventive", evidence: "PR history for calc and load code", lastTested: "2026-10-31", result: "Effective" },
  { id: "FPA-04", control: "Quarterly access review of planning roles", type: "Detective", evidence: "Role grant export signed off by Finance Systems", lastTested: "2026-10-15", result: "Effective" },
  { id: "FPA-05", control: "Snowflake-to-Adaptive load reconciled to control totals by entity", type: "Detective", evidence: "Reconciliation report (see Adaptive Migration)", lastTested: "2026-11-01", result: "Exception — 3 accounts" },
  { id: "FPA-06", control: "Actuals in the plan tie to the GL trial balance after each close", type: "Detective", evidence: "GL tie-out query per entity", lastTested: "2026-11-06", result: "Effective" },
];

// ─── Headcount by shared cost center ───────────────────────────
export interface CostCenterRow { code: string; name: string; function: string; entity: string; ccy: string; actualHc: number; planHc: number; openReqs: number; loadedCostLocal: number; loadedCostUsd: number; inAdaptive: boolean; inSnowflake: boolean }
const CC_BASE: [string, string, string, string, number, number][] = [
  ["5110", "Enterprise Sales — North America", "Sales & Marketing", "US", 2_150, 2_240],
  ["5120", "Public Sector Sales", "Sales & Marketing", "US", 610, 640],
  ["5130", "EMEA Enterprise Sales", "Sales & Marketing", "IE", 520, 545],
  ["5210", "Channel & Alliances", "Sales & Marketing", "UK", 380, 395],
  ["5310", "Marketing & Fal.Con", "Sales & Marketing", "US", 520, 530],
  ["6110", "Falcon Platform Engineering", "Research & Development", "US", 1_980, 2_060],
  ["6120", "Platform Engineering — Pune", "Research & Development", "IN", 1_140, 1_180],
  ["6130", "AI & Data Science (Charlotte AI)", "Research & Development", "US", 410, 455],
  ["6140", "SIEM Engineering — Pune", "Research & Development", "IN", 0, 60],
  ["6210", "Threat Intelligence & OverWatch", "Research & Development", "US", 700, 720],
  ["4110", "Falcon Complete Operations", "Cost of Revenue", "AU", 380, 400],
  ["4120", "Customer Support — Tokyo", "Cost of Revenue", "JP", 210, 215],
  ["7110", "Finance & Accounting", "General & Administrative", "US", 420, 425],
  ["7120", "People, Legal & IT", "General & Administrative", "IE", 610, 620],
];
const COST_USD: Record<string, number> = { "Sales & Marketing": 214_000, "Research & Development": 200_000, "Cost of Revenue": 142_000, "General & Administrative": 160_000 };
const ENT_COST: Record<string, number> = { US: 1.0, IE: 0.78, UK: 0.82, JP: 0.74, AU: 0.80, IN: 0.32 };
export function costCenters(): CostCenterRow[] {
  return CC_BASE.map(([code, name, fn, ent, act, plan]) => {
    const e = ENTITIES.find(x => x.id === ent)!;
    const fx = e.ccy === "USD" ? 1 : FX_RATES.find(f => f.ccy === e.ccy)!.q3Plan;
    const usd = plan * COST_USD[fn] * ENT_COST[ent];
    return { code, name, function: fn, entity: e.name, ccy: e.ccy, actualHc: act, planHc: plan, openReqs: plan - act, loadedCostLocal: Math.round(usd * fx), loadedCostUsd: Math.round(usd), inAdaptive: code !== "6140", inSnowflake: true };
  });
}
export const HIRING_PLAN = [
  { month: "Nov 2026", hires: 210, attrition: -95, ending: 11_665 },
  { month: "Dec 2026", hires: 180, attrition: -110, ending: 11_735 },
  { month: "Jan 2027", hires: 265, attrition: -120, ending: 11_880 },
];
