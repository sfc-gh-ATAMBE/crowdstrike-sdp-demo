// Validates the active CrowdStrike config: validator + verification gates G1–G14,
// and checks the finance model against its public anchors (FY2026 10-K, FY27 guidance).
// Usage: npx tsx tests/crwd-validation.ts
import { CONFIG } from "../src/lib/industry-config-data";
import { validateIndustryConfig } from "../src/lib/industry-config";
import { runAllGates } from "../src/lib/verification-gates";
import { arrTotals, revenueByQuarter, threeStatement } from "../src/lib/crwd/model";

let failed = 0;
const check = (name: string, ok: boolean, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`); if (!ok) failed++; };
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

const v = validateIndustryConfig(CONFIG);
check("IndustryConfig validator", v.errors.length === 0, v.errors.join("; "));
const g = runAllGates(CONFIG) as unknown as { passed?: boolean; allPassed?: boolean };
check("Verification gates G1–G14", Boolean(g.passed ?? g.allPassed));

const t = arrTotals(), r = revenueByQuarter();
check("FY26 ending ARR = $5.25B", Math.abs(t[3].ending - 5250) < 1, `${t[3].ending}M`);
check("Q4 FY26 net new ARR = $330.7M", Math.abs(t[3].netNew - 330.7) < 0.5, `${t[3].netNew}M`);
check("FY26 net new ARR ≈ $1.01B", Math.abs(sum(t.slice(0, 4).map(q => q.netNew)) - 1010) < 2, `${sum(t.slice(0, 4).map(q => q.netNew)).toFixed(0)}M`);
check("FY26 revenue ≈ $4.81B", Math.abs(sum(r.slice(0, 4).map(q => q.total)) - 4810) < 15, `${sum(r.slice(0, 4).map(q => q.total)).toFixed(0)}M`);
check("FY26 Falcon Flex ARR ≈ $1.69B", Math.abs(t[3].flexEnding - 1690) < 60, `${t[3].flexEnding}M`);
check("FY27 ending ARR within guidance ($6.47–6.52B)", t[7].ending >= 6470 && t[7].ending <= 6520, `${t[7].ending}M`);
const fy27 = sum(r.slice(4).map(q => q.total));
check("FY27 revenue within guidance ($5.87–5.93B)", fy27 >= 5870 && fy27 <= 5930, `${fy27.toFixed(0)}M`);
const ts = threeStatement();
check("Interest-on-cash solver converges (< $1K)", ts.iterations.at(-1)!.delta < 0.001, `${ts.iterations.length} passes`);
check("Config base revenue = $4.81B", CONFIG.financials.baseRevenue === 4_810_000_000);

process.exit(failed ? 1 : 0);
