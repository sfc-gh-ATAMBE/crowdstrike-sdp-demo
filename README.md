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

The six **CrowdStrike** modules sit in the planning section, after Workflow & Approvals. Each is the Configurator's standard industry page (copied from `_industry-template` by `scripts/deploy-crowdstrike-modules.py`): KPIs, AI insight, chart, planning grid with drill-down and edit log, and agent proposals. The process facts come from the Snowflake finance team's answers on how SnowPlan, Snowcast and Adaptive work.

| Module | Route | What it shows |
|---|---|---|
| ARR & Subscription Revenue | `/arr-planning` | Ending ARR by category; revenue and bookings arrive in USD from the Data Science forecasts and are mapped to entities by billing entity |
| Adaptive Transition & Loads | `/adaptive-transition` | Loads into bottom-level input intersections (GL Account > Cost Center > Month) with formulas left on; modeled vs standard sheets; USD since 2023 except S&W; Workday vs Adaptive comparison report; refresh timing (Workday → Adaptive 5 min manual / every 2 h, Adaptive → Snowhouse 45–60 min, Workday → Snowhouse 1–2 h daily) |
| LRP Statements & FCF | `/lrp-statements` | One-way 9-level chain (headcount → cost per head and expense → allocations → P&L by entity), then a consolidated annual balance sheet and FCF in one pass; interest is an input from Google Sheets via Fivetran, so there is no circularity; re-run in under 5 minutes |
| FX Rates & Currency Toggle | `/fx-rates` | Entity-to-local-currency mapping, Bloomberg forward curves versioned per forecast, %-toggle per currency (GBP +5%: £100k at 1.25 → $131,250, +$6,250); no CTA in the LRP; Adaptive rates updated monthly from the OANDA report |
| Versions, Locks & Controls | `/versions-controls` | Monthly lock around the 15th (Corporate Systems + Corporate Finance); only Workday Financials in SOX scope; metadata changes via SOX-reviewed ServiceNow tickets; SnowPlan methodology documented, access reviews by DAA |
| Headcount & Cost Centers | `/headcount-cost-centers` | S&W by function; entity and cost center from Workday Financials daily; alternate rollups; SnowPlan flags new cost centers for mapping; Excel template upload for Snowcast/BvA rollups; headcount studio shareable by end of December |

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

> **Calendar note:** All modules use the template's calendar-month engine (19-month rolling window). FY27 maps to calendar 2026.

## Run it locally (no Snowflake needed)

Every page works offline; module pages render from their row definitions. The planning grid writes edits through `logEdit` when Snowflake is reachable.

```bash
git clone https://github.com/sfc-gh-ATAMBE/crowdstrike-sdp-demo.git
cd crowdstrike-sdp-demo
npm install
npm run dev          # http://localhost:8000  → open /arr-planning
```

With **CoCo Desktop**, give CoCo the repo URL and ask it to "clone this and run it locally".

## Run it against Snowflake (live data)

The data is seeded in `AI_FDE.SDP_CRWD` on Snowhouse.

```bash
cp .env.example .env.local     # set SNOWFLAKE_USER; uses browser SSO
npm run dev
```

To seed a different schema, change `AI_FDE.SDP_CRWD` in `scripts/crwd-tokens.py`, then run:

```bash
npx tsx db/export-seed-config.ts > db/seed-config.json && node db/seed-generator.js > db/50_seed_data.sql
python3 scripts/deploy-crowdstrike-modules.py           # Phase 4C-2 module pages
node db/12b-generator.js
python3 "$HOME/Downloads/SDP Configurator 5.0/tools/append-module-formula-packs.py" scripts/deploy-crowdstrike-modules.py . AI_FDE
sed -i '' 's/AI_FDE\.PUBLIC\./AI_FDE.SDP_CRWD./g' db/12b_seed_module_formulas.sql
scripts/seed-snowflake.sh <connection>
snow sql -c <connection> -f db/99_verify.sql            # all checks must PASS
```

**Seeded tables:**

- Core plan: `FACT_PLAN_ENTRY` (278K rows), `FACT_GL_ACTUALS`, `DIM_*`, `V_PLAN_COMPOSED`, `V_CALCULATED_STATEMENT`
- Module formula packs: 42 `FORMULA_DEF` rows (6 inputs + 1 total per module, sort priority 20000+)

## Deployed copy (Snowflake App Runtime)

Snowflake App Runtime service `AI_FDE.SDP_CRWD_APP.CROWDSTRIKE_FINANCE_PLANNING`, at <https://ksyckaixd-spcs.sfcogsops-snowhouse-aws-us-west-2.us-west-2.aws.snowflake.app>. It requires Snowhouse SSO and access to the app. Redeploy with `snow app deploy --no-interactive`. The start script binds `$PORT`, which the platform sets to 8080.

## Checks

```bash
npx tsx tests/crwd-validation.ts   # config validator, gates G1–G14, module pages vs template, process facts
npx tsc --noEmit && npm run build
```

## Key files

| Path | Purpose |
|---|---|
| `src/lib/industry-config-crowdstrike.ts` | SaaS IndustryConfig: COA (deferred revenue, deferred contract costs), entities and currencies, KPIs, scenarios, narrative |
| `scripts/deploy-crowdstrike-modules.py` | Phase 4C-2: the six module pages (rows, proposals, KPIs, insight) and sidebar registration; also read by the formula-pack tool |
| `src/app/{arr-planning,adaptive-transition,lrp-statements,fx-rates,versions-controls,headcount-cost-centers}` | Generated module pages |
| `src/app/scenarios/page.tsx` | ARR-driven what-if (net new ARR, retention, Flex mix, S&M) calibrated to FY27 guidance |
| `scripts/crwd-tokens.py` | Configurator Phase 4B token substitution and schema repoint |
