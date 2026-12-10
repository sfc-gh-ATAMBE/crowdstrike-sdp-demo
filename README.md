# CrowdStrike — SnowPlan Demo (Adaptive Planning → Snowflake)

A financial planning demo for the **CrowdStrike finance org**, built on the Snowflake Decision Platform (SDP v5) with the SDP Configurator 5.0. It shows planning on Snowflake as CrowdStrike retires Workday Adaptive Planning. The six lead modules answer the questions CrowdStrike's finance team raised with Snowflake: three-statement by entity and circular links, FX and CTA, loading into Adaptive, versions and locks, SOX controls, and shared dimensions.

The top line is public. Everything below it is **synthetic**.

| Public anchor (CrowdStrike FY2026 10-K / Q4 FY26 release; FY ends Jan 31) | Value |
|---|---|
| Total revenue FY26 | $4.81B (+22%) |
| Ending ARR FY26 / net new ARR FY26 / Q4 net new ARR | $5.25B (+24%) / $1.01B / $330.7M |
| Falcon Flex ending ARR | $1.69B |
| Operating cash flow / free cash flow FY26 | $1.61B / $1.24B |
| Cash and equivalents / long-term debt (Jan 31, 2026) | $5.23B / $745.5M |
| FY27 guidance: revenue / ending ARR | $5.87–5.93B / $6.47–6.52B |

In the demo, FY27 Q3 is closed (Oct 31, 2026) and Q4 is the forecast. The FY27 forecast lands inside guidance: revenue $5.88B and ending ARR $6.48B. The operating model is non-GAAP (excluding stock-based compensation).

## What's in the demo

The **CrowdStrike Finance** modules lead the navigation:

| Module | Route | What it shows |
|---|---|---|
| ARR & Subscription Revenue | `/cs/arr` | ARR waterfall by category (new logo, expansion, contraction, churn), Falcon Flex ARR, retention, subscription revenue recognised ratably from ARR, ARR agent |
| Adaptive Migration & Load | `/cs/adaptive` | Snowflake vs Adaptive reconciliation by entity and account, load log (import type, replace vs append, confirmation check), migration phases |
| Three-Statement & Cash | `/cs/three-statement` | Entity P&L → cash flow → cash, with interest on cash solved iteratively (each pass shown) |
| FX Translation & CTA | `/cs/fx` | Plan rates by version, average / closing / historical rates, translation at budget vs Q3 plan rates, CTA by entity |
| Versions, Locks & SOX | `/cs/controls` | Version registry with a lock test (Planner is denied, Corporate FP&A succeeds), edit audit trail, SOX control matrix and evidence |
| Headcount & Cost Centers | `/cs/headcount` | Hiring plan by shared cost center and entity, local-currency cost at plan rates, sync status of the shared dimension in Adaptive |

The standard SDP planning modules follow, calibrated to the same top line:

- Executive dashboard
- Revenue
- Cost of revenue
- OpEx
- Headcount
- CapEx
- ARR & margin scenarios
- Financial statements
- Consolidation
- Workflow
- Cortex Analyst
- Reports
- Admin

Structure:

- **Entities:**
  - US (USD)
  - Ireland (EUR)
  - UK (GBP)
  - Japan (JPY)
  - Australia (AUD)
  - India (INR)
- **ARR categories:**
  - Endpoint & Core Platform
  - Cloud Security
  - Next-Gen Identity
  - Next-Gen SIEM & Data
  - Exposure Management & IT
  - Professional Services

> **Calendar note:** The six CrowdStrike modules use CrowdStrike's fiscal quarters (Feb–Jan). The standard SDP modules inherit the template's calendar-month engine. FY27 maps to calendar 2026, with the Q3 forecast switching over in November 2026.

## Run it locally (no Snowflake needed)

Every page works offline from a deterministic model (`src/lib/crwd/model.ts`). The source chip in each page header shows **Demo model**.

```bash
git clone https://github.com/sfc-gh-ATAMBE/crowdstrike-sdp-demo.git
cd crowdstrike-sdp-demo
npm install
npm run dev          # http://localhost:8000  → open /cs/arr
```

With **CoCo Desktop**, give CoCo the repo URL and ask it to "clone this and run it locally".

## Run it against Snowflake (live data)

The data is seeded in `AI_FDE.SDP_CRWD` on Snowhouse. When the app can reach Snowflake, the chip changes to the live table name, for example `AI_FDE.SDP_CRWD.CS_ARR_WATERFALL`.

```bash
cp .env.example .env.local     # set SNOWFLAKE_USER; uses browser SSO
npm run dev
```

To seed a different schema, change `AI_FDE.SDP_CRWD` in `scripts/crwd-tokens.py`, `src/app/api/crwd/route.ts` and `db/crwd-seed.ts`, then run:

```bash
npx tsx db/crwd-seed.ts > db/70_crowdstrike.sql
npx tsx db/export-seed-config.ts > db/seed-config.json && node db/seed-generator.js > db/50_seed_data.sql
node db/12b-generator.js > db/12b_seed_module_formulas.sql
scripts/seed-snowflake.sh <connection>
snow sql -c <connection> -f db/99_verify.sql            # all checks must PASS
```

**Seeded tables:**

- Core plan: `FACT_PLAN_ENTRY` (278K rows), `FACT_GL_ACTUALS`, `DIM_*`, `V_PLAN_COMPOSED`, `V_CALCULATED_STATEMENT`
- CrowdStrike modules: `CS_ARR_WATERFALL`, `CS_ADAPTIVE_RECON`, `CS_ADAPTIVE_LOAD_LOG`, `CS_FX_RATE`, `CS_VERSION_REGISTRY`, `CS_PLAN_AUDIT`, `CS_SOX_CONTROL`, `DIM_SHARED_COST_CENTER`, `V_CS_ARR_QUARTER`

## Deployed copy (Snowflake App Runtime)

Snowflake App Runtime service `AI_FDE.SDP_CRWD_APP.CROWDSTRIKE_FINANCE_PLANNING`, at <https://ksyckaixd-spcs.sfcogsops-snowhouse-aws-us-west-2.us-west-2.aws.snowflake.app>. It requires Snowhouse SSO and access to the app. Redeploy with `snow app deploy --no-interactive`. The start script binds `$PORT`, which the platform sets to 8080.

## Checks

```bash
npx tsx tests/crwd-validation.ts   # config validator, gates G1–G14, public-anchor reconciliation, solver convergence
npx tsc --noEmit && npm run build
```

## Key files

| Path | Purpose |
|---|---|
| `src/lib/industry-config-crowdstrike.ts` | SaaS IndustryConfig: COA (deferred revenue, deferred contract costs, CTA), entities and currencies, KPIs, scenarios, narrative |
| `src/lib/crwd/model.ts` | Deterministic finance model. Single source for the UI fallback and the seed |
| `src/app/cs/*` | The six CrowdStrike pages |
| `src/app/api/crwd/route.ts` | Reads `AI_FDE.SDP_CRWD.CS_*`, falls back to the model |
| `src/app/scenarios/page.tsx` | ARR-driven what-if (net new ARR, retention, Flex mix, S&M) calibrated to FY27 guidance |
| `scripts/crwd-tokens.py` | Configurator Phase 4B token substitution and schema repoint |
