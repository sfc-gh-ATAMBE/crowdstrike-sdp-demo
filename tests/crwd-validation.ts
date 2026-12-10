// Validates the active CrowdStrike config (validator + verification gates G1–G14) and the six
// Phase 4C-2 module pages: copied from the golden _industry-template, registered in the planning
// section, and consistent with the finance team's process notes (one-way calc, no CTA, FX toggle).
// Usage: npx tsx tests/crwd-validation.ts
import { readFileSync } from "fs";
import { CONFIG } from "../src/lib/industry-config-data";
import { validateIndustryConfig } from "../src/lib/industry-config";
import { runAllGates } from "../src/lib/verification-gates";
import { MODULES } from "../src/lib/context";

let failed = 0;
const check = (name: string, ok: boolean, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`); if (!ok) failed++; };

const v = validateIndustryConfig(CONFIG);
check("IndustryConfig validator", v.errors.length === 0, v.errors.join("; "));
const g = runAllGates(CONFIG) as unknown as { passed?: boolean; allPassed?: boolean };
check("Verification gates G1–G14", Boolean(g.passed ?? g.allPassed));
check("Config base revenue = $4.81B", CONFIG.financials.baseRevenue === 4_810_000_000);

const DIRS = ["arr-planning", "adaptive-transition", "lrp-statements", "fx-rates", "versions-controls", "headcount-cost-centers"];
const tplImports = readFileSync(`${process.env.HOME}/Downloads/SDP Configurator 5.0/app-template/src/app/_industry-template/page.tsx`, "utf8").split("\n").filter(l => l.startsWith("import")).join("\n");
for (const d of DIRS) {
  const s = readFileSync(`src/app/${d}/page.tsx`, "utf8");
  const m = MODULES.find(x => x.id === d);
  check(`${d}: registered in planning section (step 13+)`, !!m && m.section === "planning" && m.step >= 13);
  check(`${d}: imports identical to template`, s.split("\n").filter(l => l.startsWith("import")).join("\n") === tplImports);
  check(`${d}: 6 rows, 3 proposals, logEdit + drill-down wired`, (s.match(/aiRationale: "/g) || []).length === 6 && (s.match(/status: "pending"/g) || []).length === 3 && s.includes("logEdit({") && s.includes("onDrillDown={handleDrillDown}"));
  check(`${d}: no unresolved tokens or stubs`, !/\{\{[A-Z0-9_]+\}\}|TODO|FIXME|placeholder|coming soon/i.test(s));
}

const page = (d: string) => readFileSync(`src/app/${d}/page.tsx`, "utf8");
check("LRP: one-way chain, interest is an input", /9 levels/.test(page("lrp-statements")) && /Fivetran/.test(page("lrp-statements")) && !/solver|converge/i.test(page("lrp-statements")));
check("FX: GBP +5% example ties (£100k × 1.25 → 1.3125 = +$6,250)", Math.round(100_000 * 1.25 * 1.05) === 131_250 && page("fx-rates").includes("$131,250"));
check("FX: no CTA in the LRP; config enableCTA = false", /no CTA arises/.test(page("fx-rates")) && CONFIG.currencyConfig?.enableCTA === false);
check("Controls: monthly lock around the 15th, SOX = Workday Financials", /around the 15th/.test(page("versions-controls")) && /Workday Financials only/.test(page("versions-controls")));
check("Adaptive: input intersections, formulas stay on", /GL Account > Cost Center > Month/.test(page("adaptive-transition")) && /not turned off/.test(page("adaptive-transition")));

process.exit(failed ? 1 : 0);
