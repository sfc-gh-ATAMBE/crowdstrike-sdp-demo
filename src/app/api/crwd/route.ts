import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/snowflake";
import {
  arrWaterfall, arrTotals, revenueByQuarter, reconciliation, threeStatement, fxTranslation, costCenters,
  LOAD_LOG, MIGRATION_PLAN, FX_RATES, TRANSLATION_RULES, VERSIONS, AUDIT_TRAIL, SOX_CONTROLS, HIRING_PLAN,
} from "@/lib/crwd/model";

// CrowdStrike finance API — reads AI_FDE.SDP_CRWD.CS_* (seeded by db/70_crowdstrike.sql)
// and falls back to the deterministic model (src/lib/crwd/model.ts) the seed was generated from.
const S = "AI_FDE.SDP_CRWD";

const SQL: Record<string, string> = {
  arr: `SELECT FISCAL_QUARTER AS "quarter", CATEGORY AS "category", IS_CLOSED AS "closed", OPENING_ARR AS "opening", NEW_LOGO AS "newLogo",
    EXPANSION AS "expansion", CONTRACTION AS "contraction", CHURN AS "churn", NET_NEW_ARR AS "netNew", ENDING_ARR AS "ending", FLEX_ENDING_ARR AS "flexEnding"
    FROM ${S}.CS_ARR_WATERFALL ORDER BY QUARTER_SEQ, CATEGORY_SEQ`,
  recon: `SELECT ENTITY AS "entity", ACCOUNT AS "account", SNOWFLAKE_USD_M AS "snowflake", ADAPTIVE_USD_M AS "adaptive", VARIANCE_USD_M AS "variance",
    STATUS AS "status", NOTE AS "note" FROM ${S}.CS_ADAPTIVE_RECON ORDER BY ENTITY_SEQ, ACCOUNT_SEQ`,
  loads: `SELECT RUN_ID AS "run", STARTED AS "started", TARGET AS "target", IMPORT_TYPE AS "importType", ROWS_LOADED AS "rows",
    DURATION_SEC AS "durationSec", RESULT AS "result", CHECK_DESC AS "check" FROM ${S}.CS_ADAPTIVE_LOAD_LOG ORDER BY RUN_ID`,
  fxrates: `SELECT CCY AS "ccy", BUDGET_RATE AS "budget", Q3_PLAN_RATE AS "q3Plan", AVG_YTD_RATE AS "avgYtd", CLOSING_RATE AS "closing", HISTORICAL_RATE AS "historical"
    FROM ${S}.CS_FX_RATE ORDER BY CCY_SEQ`,
  versions: `SELECT VERSION_ID AS "id", VERSION_NAME AS "name", VERSION_TYPE AS "type", FX_POLICY AS "fxPolicy", LOCKED_THROUGH AS "lockedThrough",
    LOCKED_BY AS "lockedBy", LOCKED_AT AS "lockedAt", STATUS AS "status" FROM ${S}.CS_VERSION_REGISTRY ORDER BY VERSION_ID`,
  audit: `SELECT CHANGED_AT AS "ts", CHANGED_BY AS "user", VERSION_NAME AS "version", ENTITY AS "entity", ACCOUNT AS "account", PERIOD AS "period",
    VALUE_BEFORE AS "before", VALUE_AFTER AS "after", METHOD AS "method", REASON AS "reason" FROM ${S}.CS_PLAN_AUDIT ORDER BY CHANGED_AT DESC`,
  controls: `SELECT CONTROL_ID AS "id", CONTROL_DESC AS "control", CONTROL_TYPE AS "type", EVIDENCE AS "evidence", LAST_TESTED AS "lastTested", RESULT AS "result"
    FROM ${S}.CS_SOX_CONTROL ORDER BY CONTROL_ID`,
  costcenters: `SELECT COST_CENTER AS "code", NAME AS "name", FUNCTION AS "function", ENTITY AS "entity", CCY AS "ccy", ACTUAL_HC AS "actualHc", PLAN_HC AS "planHc",
    OPEN_REQS AS "openReqs", LOADED_COST_LOCAL AS "loadedCostLocal", LOADED_COST_USD AS "loadedCostUsd", IN_ADAPTIVE AS "inAdaptive", IN_SNOWFLAKE AS "inSnowflake"
    FROM ${S}.DIM_SHARED_COST_CENTER ORDER BY COST_CENTER`,
};

// Keep identifiers and labels as strings; Snowflake returns NUMBER columns as strings
const TEXT_KEYS = new Set(["quarter", "code", "run", "started", "lockedAt", "lastTested", "ts", "period"]);

function model(view: string): unknown {
  switch (view) {
    case "arr": return arrWaterfall();
    case "arr-totals": return arrTotals();
    case "revenue": return revenueByQuarter();
    case "recon": return reconciliation();
    case "loads": return LOAD_LOG;
    case "migration": return MIGRATION_PLAN;
    case "three-statement": return threeStatement();
    case "fxrates": return FX_RATES;
    case "fx": return fxTranslation();
    case "fx-rules": return TRANSLATION_RULES;
    case "versions": return VERSIONS;
    case "audit": return AUDIT_TRAIL;
    case "controls": return SOX_CONTROLS;
    case "costcenters": return costCenters();
    case "hiring": return HIRING_PLAN;
    default: return null;
  }
}

export async function GET(req: NextRequest) {
  const view = req.nextUrl.searchParams.get("view") || "arr";
  const fallback = model(view);
  if (fallback === null) return NextResponse.json({ error: `unknown view ${view}` }, { status: 400 });
  if (SQL[view]) {
    const rows = await executeQuery(SQL[view]);
    if (rows.length) {
      const data = rows.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v) && !TEXT_KEYS.has(k) ? Number(v) : v])));
      return NextResponse.json({ source: "snowflake", table: `${S}.${SQL[view].match(/FROM \S+\.(\w+)/)?.[1]}`, data });
    }
  }
  return NextResponse.json({ source: "model", data: fallback });
}
