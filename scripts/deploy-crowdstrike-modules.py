#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════
# SDP v5 Phase 4C-2 — CrowdStrike industry module pages (SaaS / Cybersecurity)
# Copies the golden tokenized app-template/src/app/_industry-template/page.tsx and rewrites ONLY the
# creative blocks (constants, rows, KPIs, proposals, tabs, anomalies, insight, recommendation, chart type).
# Imports, component props, callbacks, grid and DrillDown wiring stay byte-identical to the template.
# Row tuples are also read by tools/append-module-formula-packs.py (Phase 5C).
# Process facts (calculation order, FX, Adaptive loads, refresh cadence, locks, SOX scope, dimensions)
# come from the Snowflake finance team's answers on SnowPlan, Snowcast and Adaptive.
# ALL figures are SYNTHETIC demo data, scaled to CrowdStrike public FY26 results and FY27 guidance.
# Usage: python3 scripts/deploy-crowdstrike-modules.py
# ═══════════════════════════════════════════════════════════════
import json, os, re, shutil

SKILL = os.path.expanduser("~/Downloads/SDP Configurator 5.0")
SRC = f"{SKILL}/app-template/src/app/_industry-template/page.tsx"
DEP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FLAT = [1.0] * 12
GROW = [0.965, 0.97, 0.975, 0.98, 0.985, 0.99, 0.995, 1.0, 1.005, 1.01, 1.015, 1.02]
SUBS = [1.02, 0.96, 0.98, 0.99, 1.0, 0.99, 1.0, 1.01, 1.0, 1.02, 1.01, 1.03]
OPEX = [1.06, 0.95, 1.0, 0.98, 1.0, 1.01, 0.97, 0.96, 1.03, 1.01, 1.0, 1.04]
CASH = [1.35, 0.85, 0.9, 1.15, 0.85, 0.9, 1.05, 0.85, 0.9, 1.1, 0.95, 1.15]
SW = [1.03, 0.98, 1.0, 1.01, 1.02, 1.03, 1.0, 0.99, 1.0, 1.01, 1.02, 1.05]

MODULES = [
  dict(dir="arr-planning", slug="arr", title="ARR & Subscription Revenue",
  label="ARR & Subscription Revenue", icon="trending-up", role="revenue_lead",
  subtitle="Ending ARR by category — new logo, expansion, contraction and churn — with subscription revenue recognised ratably from ARR",
  agent=("Cortex ARR Advisor", "Q3 Forecast"), chart="stacked-area",
  tabs=("ARR by Category", "Category Breakdown", "ARR Trend"),
  rows=[
    ("arr-endpoint", "Endpoint & Core Platform ARR", 2_900_000_000, GROW, "The largest ARR block at about $2.9B. Growth now comes mainly from module adoption on existing endpoint customers rather than new seats. The Data Science bookings forecast arrives in USD and is mapped to legal entities by billing entity, so this row needs no currency translation."),
    ("arr-cloud", "Cloud Security ARR", 1_150_000_000, GROW, "Cloud security ARR of about $1.15B is growing faster than the platform average. Expansion is driven by runtime protection attached to existing cloud workloads. The forecast follows the Data Science curve with a Q4 seasonal lift from public-sector renewals."),
    ("arr-siem", "Next-Gen SIEM ARR", 700_000_000, GROW, "Next-Gen SIEM is the fastest-growing category at about $0.7B of ARR. Most new ARR comes from displacing legacy SIEM vendors at renewal. Data ingestion cost grows with it, so the cost of revenue plan reads the same ARR driver."),
    ("arr-identity", "Identity Protection ARR", 560_000_000, GROW, "Identity protection ARR of about $0.56B, mostly sold through Falcon Flex. Flex re-ups convert committed spend into new modules, which shows up here as expansion rather than new logo ARR."),
    ("arr-exposure", "Exposure Management & IT ARR", 420_000_000, GROW, "Exposure management and IT automation ARR of about $0.42B. This category depends on Flex conversion; the model ties its expansion to the Flex re-up calendar with a one-quarter lag."),
    ("arr-services", "Falcon Complete & Services ARR", 330_000_000, GROW, "Managed detection (Falcon Complete) and recurring services ARR of about $0.33B. Delivery cost is headcount-driven, so its gross margin is planned with the headcount module rather than with cloud cost."),
  ],
  proposals=[
    dict(id="arr-p1", level="cluster", dimensions={"ARR Category": "Next-Gen SIEM ARR"}, metric="Q4 Net New ARR — SIEM ($M)", current=62, proposed=70, confidence=0.74, rationale="The renewal calendar shows 41 legacy SIEM contracts expiring in Q4 at accounts that already run the Falcon platform. At the trailing 38% displacement rate that adds about $8M of net new ARR above the current forecast. The Data Science forecast has not yet picked up the last two quarters of win rates."),
    dict(id="arr-p2", level="cluster", dimensions={"ARR Category": "Identity Protection ARR"}, metric="Flex Re-up Conversion to Identity (%)", current=24, proposed=28, confidence=0.69, rationale="Customers re-upping Falcon Flex in Q3 moved 28% of the new commitment into identity modules, against 24% in the plan. Updating the conversion rate adds about $5M of identity ARR by year-end, with no change to total Flex bookings."),
    dict(id="arr-p3", level="leaf", dimensions={"ARR Category": "Endpoint & Core Platform ARR"}, metric="Gross Retention — Endpoint (%)", current=97.0, proposed=96.6, confidence=0.71, rationale="Contraction in the SMB segment rose for two quarters as customers consolidated seats. Lowering endpoint gross retention by 0.4 points takes about $12M off ending ARR. Accept to keep the forecast prudent, or keep 97% if the SMB win-back programme holds."),
  ],
  kpis=[
    ("Ending ARR", "", 2.8, [5.25, 5.45, 5.66, 5.85, 5.97, 6.06], "stock"),
    ("Net New ARR — FY27 pace", "$1.27B", 1.6, [1.18, 1.2, 1.22, 1.24, 1.25, 1.27], None),
    ("Falcon Flex ARR", "$2.80B", 6.1, [1.69, 1.95, 2.2, 2.45, 2.64, 2.8], None),
    ("Gross Retention", "97.0%", 0.0, [97.0, 97.1, 97.0, 97.0, 96.9, 97.0], None),
  ],
  anomalies=[
    ("arr-anom-1", "arr-siem", 2, "HIGH", "SIEM net new ARR in the forecast is flat month on month while the renewal calendar has 41 legacy SIEM contracts expiring. Check whether the Data Science forecast includes the Q4 displacement pipeline.", 1.03),
    ("arr-anom-2", "arr-endpoint", 4, "MEDIUM", "Endpoint ARR growth slows to 0.3% a month, below the trailing 0.5%. SMB contraction explains about half; the rest has no driver in the plan.", 0.995),
  ],
  insight="Ending ARR is about $6.06B at Q3 FY27, and net new ARR is pacing to $1.27B for the year against the $1.25B plan. Falcon Flex now carries about $2.80B of ARR, and re-ups move committed spend into SIEM, identity and exposure management. Revenue and bookings come from the Data Science forecasts already in USD and are mapped to legal entities by billing entity, so the ARR plan feeds the P&L by entity without currency translation. Subscription revenue is recognised ratably from the same ARR, so revenue cannot drift from the ARR plan.",
  recommend="Add the Q4 SIEM displacement pipeline (+$8M net new ARR) and update the Flex-to-identity conversion (+$5M); offset with a 0.4-point endpoint retention haircut (−$12M) until the SMB trend turns."),

  dict(dir="adaptive-transition", slug="adt", title="Adaptive Transition & Data Loads",
  label="Adaptive Transition & Loads", icon="plug", role="fpa_director",
  subtitle="P&L loads into Adaptive input intersections (GL Account > Cost Center > Month), refresh timing from Workday and to Snowhouse, and the month-end Workday vs Adaptive comparison",
  agent=("Cortex Adaptive Load Agent", "Month-End Load"), chart="stacked-bar",
  tabs=("Loaded P&L by Sheet", "Load Breakdown", "Load Trend"),
  rows=[
    ("adt-revenue", "Revenue — standard sheet (reporting), USD", 490_000_000, SUBS, "Revenue is reported on a standard sheet in Adaptive. Customer, product and billing data stay out of Adaptive, so there is no need for cube sheets. Actuals arrive from Workday Financials; the forecast is loaded in USD."),
    ("adt-cor", "Cost of Revenue — modeled sheet, USD", 118_000_000, OPEX, "P&L detail sits on modeled sheets. Data is loaded into bottom-level input intersections (GL Account > Cost Center > Month); Adaptive formulas are not turned off or overridden. Loaded in USD since 2023."),
    ("adt-sm", "Sales & Marketing (excl. S&W) — modeled sheet, USD", 96_000_000, OPEX, "Non-salary sales and marketing expense loaded in USD to input accounts. Fal.Con and the Q4 field kick-off drive the seasonal peaks. Loads land in input intersections only, so parent totals keep calculating in Adaptive."),
    ("adt-rd", "R&D (excl. S&W) — modeled sheet, USD", 54_000_000, OPEX, "Non-salary R&D expense, mostly cloud tooling and third-party software, loaded in USD. The comparison report against Workday runs once accounting has finalised the month's postings."),
    ("adt-ga", "G&A (excl. S&W) — modeled sheet, USD", 26_000_000, OPEX, "Non-salary G&A, including audit, legal and facilities, loaded in USD. GL account and cost center changes reach Adaptive through the daily Workday Financials integration and are tracked in ServiceNow tickets."),
    ("adt-sw", "Salaries & Wages — modeled sheet, local currency", 232_000_000, SW, "Salaries and wages are the one area still loaded in local currency and translated in Adaptive. Everything else moved to USD from 2023; between 2019 and 2022 all loads were in local currency. Rates are checked monthly from the OANDA report accounting sends."),
  ],
  proposals=[
    dict(id="adt-p1", level="cluster", dimensions={"Sheet": "Salaries & Wages — modeled sheet, local currency"}, metric="S&W Cost Centers Out of Tolerance", current=3, proposed=0, confidence=0.77, rationale="The Workday vs Adaptive comparison report flags 3 cost centers in Japan and India where S&W differs by more than the tolerance. All three were posted after the scheduled refresh. A manual refresh of actuals from Workday Financials takes about 5 minutes and should clear them before the comparison is signed off."),
    dict(id="adt-p2", level="cluster", dimensions={"Sheet": "Revenue — standard sheet (reporting), USD"}, metric="Close-Day Refresh Lag (hours)", current=2.0, proposed=0.1, confidence=0.72, rationale="Outside close, the scheduled Workday to Adaptive refresh every 2 hours is enough because accounting does not post constantly. On the last two close days, trigger the manual refresh (about 5 minutes) after each posting batch so the revenue report reflects final numbers the same hour."),
    dict(id="adt-p3", level="leaf", dimensions={"Sheet": "Cost of Revenue — modeled sheet, USD"}, metric="Adaptive → Snowhouse Export (minutes)", current=60, proposed=45, confidence=0.64, rationale="The forecast export from Adaptive to Snowhouse takes 45 minutes to an hour depending on volume. Exporting only the changed versions on close days keeps it near 45 minutes, so the BvA app reads the new forecast sooner."),
  ],
  kpis=[
    ("Workday → Adaptive Refresh", "5 min manual · every 2 h", 0.0, [2, 2, 2, 2, 2, 2], None),
    ("Adaptive → Snowhouse Export", "45–60 min", 0.0, [55, 60, 50, 45, 55, 50], None),
    ("Workday → Snowhouse Actuals", "1–2 h, daily", 0.0, [1.5, 2, 1.5, 1.8, 1.6, 1.7], None),
    ("Loaded P&L (last 7 actual months)", "", 2.4, [6.9, 7.0, 7.0, 7.1, 7.1, 7.2], "annual"),
  ],
  anomalies=[
    ("adt-anom-1", "adt-revenue", 2, "HIGH", "Revenue in Adaptive is below the Workday ledger for this month: postings made after the last scheduled refresh are missing. Run the manual Workday refresh (about 5 minutes) before the comparison report.", 1.01),
    ("adt-anom-2", "adt-cor", 4, "MEDIUM", "Cost of revenue loaded to a parent account instead of a bottom-level input intersection. Adaptive formulas recalculate the parent and overwrite the load; reload at GL Account > Cost Center > Month.", 1.0),
  ],
  insight="Snowflake loads the P&L into Adaptive's bottom-level input intersections (GL Account > Cost Center > Month) and leaves Adaptive formulas on, so parent totals keep calculating. P&L detail sits on modeled sheets and revenue and P&L reporting on standard sheets; cube sheets are not needed because customer, product and billing data stay out of Adaptive. Loads have been in USD since 2023, except salaries and wages, which are still in local currency. A load is confirmed with a Workday vs Adaptive comparison report (Matrix or OfficeConnect) once accounting has finalised the month. Timing: Workday to Adaptive takes 5 minutes on a manual refresh or runs every 2 hours on schedule; the Adaptive forecast export to Snowhouse takes 45–60 minutes; Workday actuals reach Snowhouse in 1–2 hours on the daily job.",
  recommend="Run a manual Workday refresh after each close-day posting batch to clear the 3 S&W cost centers out of tolerance, then sign off the comparison report; keep the 2-hour schedule outside close."),

  dict(dir="lrp-statements", slug="lrp", title="LRP Three-Statement & Free Cash Flow",
  label="LRP Statements & FCF", icon="file-text", role="cfo",
  subtitle="One-way calculation chain: headcount → cost per head and expense → allocations → P&L by entity, then the consolidated annual balance sheet and FCF in a single pass",
  agent=("Cortex LRP Agent", "Long Range Plan"), chart="waterfall",
  tabs=("FCF Build", "FCF Components", "FCF Trend"),
  rows=[
    ("lrp-opinc", "Operating income (P&L by entity)", 12_000_000, OPEX, "The P&L is the only statement with an entity dimension. It comes out of the 9-level chain that writes each step to Snowflake tables: headcount, cost per head and expense, exceptions and allocations, then the P&L. The chain cannot loop back on itself."),
    ("lrp-interest", "Net interest income — input from Google Sheets (Fivetran)", 17_000_000, FLAT, "Net interest income and interest expense are manual inputs by fiscal year and entity, loaded from Google Sheets through Fivetran. They are not calculated from forecast cash, so nothing feeds back from the balance sheet into the P&L. If the cash outlook changes materially, the input sheet has to be updated by hand."),
    ("lrp-tax", "Cash taxes", -8_000_000, CASH, "Cash taxes are derived from the P&L after the chain completes. Like the rest of the cash flow, they are consolidated and annual in the LRP."),
    ("lrp-noncash", "Non-cash: stock-based comp + D&A", 95_000_000, FLAT, "Stock-based compensation and depreciation are added back. Both are driven by headcount and capex in the chain, so they move when the hiring plan moves."),
    ("lrp-wc", "Working capital & deferred revenue", 55_000_000, CASH, "Billings ahead of revenue build deferred revenue, which is the largest working-capital source of cash. The balance sheet is calculated after the P&L from historical statements, the P&L forecast and builder inputs."),
    ("lrp-capex", "Capex & capitalised software", -44_000_000, CASH, "Data centre and cloud capacity, capitalised internal-use software and offices, about 8% of revenue. Capex feeds depreciation in the next run, not in the same pass."),
  ],
  proposals=[
    dict(id="lrp-p1", level="cluster", dimensions={"Line": "Net interest income — input from Google Sheets (Fivetran)"}, metric="FY28 Net Interest Income ($M)", current=204, proposed=188, confidence=0.73, rationale="The buyback in the current scenario lowers average cash by about $400M in FY28. Interest is an input and does not respond to the forecast cash balance, so the interest sheet still shows $204M. At a 4% yield, update the FY28 input to about $188M to keep the P&L consistent with the cash outlook."),
    dict(id="lrp-p2", level="cluster", dimensions={"Line": "Working capital & deferred revenue"}, metric="Deferred Revenue Growth (%)", current=22, proposed=20, confidence=0.67, rationale="Billings growth in the ARR module slows from 22% to 20% as Flex shifts more customers to annual billing. Lowering deferred revenue growth cuts LRP free cash flow by about $35M a year. The change re-runs in under 5 minutes."),
    dict(id="lrp-p3", level="leaf", dimensions={"Line": "Capex & capitalised software"}, metric="Capex % of Revenue", current=8.0, proposed=7.5, confidence=0.62, rationale="Cloud capacity commitments for FY28 are 6% below the plan assumption. Moving capex from 8.0% to 7.5% of revenue adds about $30M of free cash flow; depreciation follows in the next run."),
  ],
  kpis=[
    ("Free Cash Flow (last 7 actual months)", "", 4.2, [0.72, 0.76, 0.79, 0.83, 0.85, 0.88], "annual"),
    ("Re-run After One Assumption", "< 5 min", 0.0, [5, 4.6, 4.4, 4.3, 4.2, 4.1], None),
    ("Calculation Chain", "9 levels, one-way", 0.0, [9, 9, 9, 9, 9, 9], None),
    ("Circular References", "0", 0.0, [0, 0, 0, 0, 0, 0], None),
  ],
  anomalies=[
    ("lrp-anom-1", "lrp-interest", 2, "HIGH", "Net interest income is unchanged although the scenario lowers forecast cash by about $400M. Interest is an input, not calculated from cash — update the Google Sheets input for the affected fiscal years.", 0.92),
    ("lrp-anom-2", "lrp-wc", 4, "MEDIUM", "Deferred revenue grows faster than billings in the ARR module for this period. Check the billing-term assumption before the balance sheet run.", 0.95),
  ],
  insight="SnowPlan avoids circularity instead of iterating through it. The engine is a one-way chain of 9 levels, each writing to Snowflake tables: headcount, cost per head and expense, exceptions and allocations, then the P&L by entity. The balance sheet and free cash flow are calculated afterwards, in a single pass triggered separately, as consolidated annual statements in USD with no entity dimension. Net income flows into retained earnings and cash, but nothing flows back: net interest income and interest expense are manual inputs by fiscal year and entity, loaded from Google Sheets through Fivetran. The tradeoff is that interest does not respond to forecast cash, so a material change such as higher opex or a buyback needs the interest sheet updated by hand. Changing one assumption and re-running takes under 5 minutes. The in-year balance sheet forecast lives in Google Sheets, and in-year cash is moving to the separate FCF app that builds actuals from journals.",
  recommend="Update the FY28 interest input to about $188M for the buyback scenario and re-run (under 5 minutes); the consolidated balance sheet and FCF follow in one pass."),

  dict(dir="fx-rates", slug="fxr", title="FX Rates & Currency Toggle",
  label="FX Rates & Currency Toggle", icon="globe", role="fpa_director",
  subtitle="Entity-to-local-currency mapping, Bloomberg forward curves versioned with each forecast, and a %-toggle per currency for sensitivity and scenario planning",
  agent=("Cortex FX Agent", "Forecast FX"), chart="bar",
  tabs=("USD Expense by Currency", "Currency Breakdown", "FX Trend"),
  rows=[
    ("fxr-gbp", "CrowdStrike UK Ltd — GBP expense in USD", 10_416_667, FLAT, "The UK entity maps to GBP in the entity-to-local-currency master table maintained by Strategic Finance. £100M a year of expense at the 1.25 Bloomberg forward rate is $125.0M. With the GBP toggle at +5% the scenario rate is 1.3125 and the same expense is $131.25M — $6.25M more."),
    ("fxr-eur", "CrowdStrike Ireland Ltd — EUR expense in USD", 14_200_000, FLAT, "Ireland maps to EUR. The base rate comes from the Bloomberg forward curve loaded for this forecast; the prior forecast's curve is kept as a separate version for comparison."),
    ("fxr-jpy", "CrowdStrike Japan G.K. — JPY expense in USD", 5_100_000, FLAT, "Japan maps to JPY. A weaker yen on the forward curve lowers the USD cost of the Japan entity; the toggle lets the team model a management view that differs from the forward rate."),
    ("fxr-inr", "CrowdStrike India Pvt Ltd — INR expense in USD", 9_300_000, FLAT, "India maps to INR and carries most of the R&D services cost outside the US. The forward curve implies gradual INR depreciation, which reduces the USD cost each year."),
    ("fxr-aud", "CrowdStrike Australia Pty — AUD expense in USD", 4_200_000, FLAT, "Australia maps to AUD. A new entity would need a row in the mapping table before its expense can be translated."),
    ("fxr-usd", "CrowdStrike, Inc. (US) — USD expense", 236_000_000, OPEX, "The US entity is already in USD, so the toggle does not apply. In the LRP, cost per head and expense arrive from Adaptive in USD with entity-level location premiums."),
  ],
  proposals=[
    dict(id="fxr-p1", level="cluster", dimensions={"Currency": "CrowdStrike UK Ltd — GBP expense in USD"}, metric="GBP Toggle (%)", current=0, proposed=5, confidence=0.6, rationale="Management expects sterling to strengthen against the forward curve. Setting the GBP toggle to +5% moves the scenario rate from 1.25 to 1.3125 and raises UK expense from $125.0M to $131.25M a year (+$6.25M). The base forecast stays on the Bloomberg curve; the toggle is a scenario on top."),
    dict(id="fxr-p2", level="cluster", dimensions={"Currency": "CrowdStrike Ireland Ltd — EUR expense in USD"}, metric="EUR Forward Curve Version", current=1, proposed=2, confidence=0.82, rationale="Strategic Finance loaded the new Bloomberg forward curves for this forecast. Switch the EUR base to the new curve version; the previous curve stays versioned so the two forecasts can be compared on their own rates."),
    dict(id="fxr-p3", level="leaf", dimensions={"Currency": "CrowdStrike India Pvt Ltd — INR expense in USD"}, metric="INR Toggle (%)", current=0, proposed=-3, confidence=0.55, rationale="A −3% INR sensitivity shows how much of the India R&D cost saving depends on the forward curve: about $3.3M a year. Use it as a sensitivity, not as the base case."),
  ],
  kpis=[
    ("GBP Base Rate (forward)", "1.2500", 0.0, [1.27, 1.26, 1.26, 1.25, 1.25, 1.25], None),
    ("GBP Scenario Rate (+5%)", "1.3125", 5.0, [1.25, 1.25, 1.3125, 1.3125, 1.3125, 1.3125], None),
    ("UK Expense Impact of Toggle", "+$6.25M", 5.0, [0, 0, 6.25, 6.25, 6.25, 6.25], None),
    ("All-Entity Expense in USD (last 7 actual months)", "", -0.4, [1.96, 1.95, 1.95, 1.94, 1.95, 1.95], "annual"),
  ],
  anomalies=[
    ("fxr-anom-1", "fxr-gbp", 2, "MEDIUM", "UK expense uses the previous forecast's GBP forward curve for this period. Switch to the curve version loaded for the current forecast.", 1.01),
    ("fxr-anom-2", "fxr-aud", 4, "LOW", "A new Australian cost center appears in the P&L without a currency mapping check. Confirm the entity row in the entity-to-local-currency table.", 1.0),
  ],
  insight="Each legal entity maps to its local operating currency in a master table that Strategic Finance maintains in SnowPlan and updates when an entity is added. Base rates come from Bloomberg forward curves, loaded with each new forecast; earlier curves are kept as versions for comparison. A toggle per currency moves the rate by a user-defined percentage for sensitivity analysis, scenario planning, or a management view that differs from the forward curve. Example: £100,000 of UK expense at 1.25 is $125,000; with GBP +5% the rate is 1.3125 and the cost is $131,250, $6,250 more. In the LRP, entity is a way to allocate USD rather than a local-currency ledger, and the balance sheet is one consolidated annual USD statement, so no CTA arises. In-year, Adaptive rates are updated by hand each month from the OANDA report accounting sends, and Snowcast is building a similar FX rates sheet.",
  recommend="Load the new Bloomberg curves as the base for this forecast and keep the GBP +5% toggle as a named scenario (+$6.25M of UK expense); the previous curve version stays for comparison."),

  dict(dir="versions-controls", slug="vc", title="Versions, Locks & Controls",
  label="Versions, Locks & Controls", icon="lock", role="fpa_director",
  subtitle="Monthly forecast lock around the 15th, ServiceNow-tracked metadata changes, SOX scope and access reviews",
  agent=("Cortex Controls Agent", "Monthly Lock"), chart="stacked-bar",
  tabs=("Forecast Under Lock", "Changes by Function", "Lock Trend"),
  rows=[
    ("vc-sm", "Sales & Marketing — locked forecast", 245_000_000, OPEX, "Adaptive admins lock the forecast monthly around the 15th; Corporate Systems and Corporate Finance coordinate the date. After the lock, the version is read-only for planners until the next cycle opens."),
    ("vc-rd", "R&D — locked forecast", 176_000_000, OPEX, "R&D forecast held under the monthly lock. Edits after the lock go into the next working version rather than the locked one, so the comparison always has a fixed reference."),
    ("vc-ga", "G&A — locked forecast", 74_000_000, OPEX, "G&A forecast under the monthly lock. Planning outputs in Adaptive, Snowcast and SnowPlan are not in SOX scope today; Workday Financials is."),
    ("vc-cor", "Cost of Revenue — locked forecast", 118_000_000, OPEX, "Cost of revenue held under the same lock. GL account and cost center changes behind these lines come in through ServiceNow tickets, which SOX reviews because they originate in Workday Financials."),
    ("vc-postlock", "Post-lock adjustments (next working version)", 2_400_000, FLAT, "Adjustments entered after the lock date. They land in the next working version and are visible as a separate line until the next lock."),
    ("vc-metadata", "Metadata-driven restatements (ServiceNow)", 600_000, FLAT, "Amounts moved by approved metadata changes, such as a cost center re-mapped to a new parent. Each change carries its ServiceNow ticket; Corporate Systems keeps design docs and trackers for larger Adaptive model changes."),
  ],
  proposals=[
    dict(id="vc-p1", level="cluster", dimensions={"Line": "Post-lock adjustments (next working version)"}, metric="Post-Lock Adjustments ($M)", current=2.4, proposed=1.2, confidence=0.66, rationale="Half of the post-lock adjustments in the last three cycles were S&W true-ups that posted in Workday after the 15th. Moving the lock two business days after the S&W posting date would bring them into the locked version, if Corporate Systems and Corporate Finance agree the new date."),
    dict(id="vc-p2", level="cluster", dimensions={"Line": "Metadata-driven restatements (ServiceNow)"}, metric="Open Metadata Tickets", current=7, proposed=2, confidence=0.7, rationale="Seven ServiceNow metadata tickets are approved but not yet reflected in the alternate rollups. Applying them before the lock avoids restating the locked forecast afterwards."),
    dict(id="vc-p3", level="leaf", dimensions={"Line": "G&A — locked forecast"}, metric="Access Review Exceptions", current=3, proposed=0, confidence=0.75, rationale="The latest SnowPlan access review by the DAA team found 3 users with write access who left the planning process. Removing them before the next lock keeps edit rights to current planners."),
  ],
  kpis=[
    ("Forecast Lock", "Monthly, around the 15th", 0.0, [15, 15, 14, 15, 16, 15], None),
    ("SOX Scope", "Workday Financials only", 0.0, [1, 1, 1, 1, 1, 1], None),
    ("Metadata Changes", "ServiceNow, SOX-reviewed", 0.0, [9, 6, 8, 7, 10, 7], None),
    ("Locked Forecast (last 7 actual months)", "", 1.8, [4.1, 4.12, 4.15, 4.18, 4.2, 4.25], "annual"),
  ],
  anomalies=[
    ("vc-anom-1", "vc-sm", 2, "MEDIUM", "An S&M change was entered against the locked version after the 15th. It should sit in the next working version; move it and record the reason.", 1.0),
    ("vc-anom-2", "vc-rd", 4, "LOW", "R&D cost center re-mapped without a linked ServiceNow ticket. Attach the ticket before the next lock.", 1.0),
  ],
  insight="Adaptive admins lock the forecast once a month, around the 15th, on a date Corporate Systems and Corporate Finance agree. Workday Financials is in SOX scope; Adaptive actuals and forecast, Snowcast and SnowPlan are not today, although Snowcast's scope could change. GL account and cost center changes that reach Adaptive are tracked in ServiceNow tickets, which SOX reviews, and Corporate Systems keeps design docs and project trackers for Adaptive model changes. SnowPlan's methodology is documented, and the DAA team runs its access reviews. Snowcast forecast changes are native in Snowflake, so they are live without an export.",
  recommend="Apply the 7 approved ServiceNow metadata tickets and remove the 3 stale write users before the next lock around the 15th, so the locked version needs no restatement."),

  dict(dir="headcount-cost-centers", slug="hcc", title="Headcount & Cost Centers",
  label="Headcount & Cost Centers", icon="users", role="hr_director",
  subtitle="Salaries and wages by function on Workday Financials entities and cost centers — daily dimension import, alternate rollups and mapping of new cost centers",
  agent=("Cortex Headcount Agent", "Hiring Plan"), chart="stacked-area",
  tabs=("S&W by Function", "Cost Center Breakdown", "S&W Trend"),
  rows=[
    ("hcc-sm", "Sales & Marketing — salaries & wages", 98_000_000, SW, "Field sales, channel and marketing headcount. Entity and cost center come from Workday Financials; finance-reporting rollups such as region and segment are alternate hierarchies maintained in Adaptive."),
    ("hcc-rd", "R&D — salaries & wages", 82_000_000, SW, "Platform engineering and threat research. In the LRP, headcount is spread across entities by entity mix and costed at USD cost per head with entity-level location premiums."),
    ("hcc-ga", "G&A — salaries & wages", 29_000_000, SW, "Finance, legal, people and IT. G&A cost centers change most often; each change starts in Workday Financials and reaches Adaptive through the daily integration."),
    ("hcc-cor", "Falcon Complete & Support — salaries & wages", 36_000_000, SW, "Managed detection analysts and customer support, planned against Falcon Complete ARR. Delivery headcount is the main cost driver of services gross margin."),
    ("hcc-new", "New cost centers pending mapping", 1_300_000, FLAT, "Cost centers created in Workday Financials this month. Adaptive imports them daily; SnowPlan flags them and a user maps each one to the planning tables before it rolls up."),
    ("hcc-alt", "Alternate-rollup reclasses (Excel upload)", -400_000, FLAT, "Snowcast and the BvA app take the hierarchy from an ad hoc Adaptive export today. Because alternate hierarchies do not live in Workday Financials, they will be updated manually or in bulk with an Excel template upload."),
  ],
  proposals=[
    dict(id="hcc-p1", level="cluster", dimensions={"Line": "New cost centers pending mapping"}, metric="Unmapped Cost Centers", current=4, proposed=0, confidence=0.81, rationale="SnowPlan flags 4 cost centers created in Workday Financials this month that have no planning mapping. Three follow the parent of an existing cost center in the same function; mapping them now lets $1.3M a month of S&W roll up to the right function before the hiring plan is reviewed."),
    dict(id="hcc-p2", level="cluster", dimensions={"Line": "Alternate-rollup reclasses (Excel upload)"}, metric="Rollup Changes via Excel Template", current=0, proposed=12, confidence=0.68, rationale="Twelve cost centers moved between regional rollups in Adaptive this quarter. Apply the same changes to Snowcast and the BvA app with one Excel template upload, so all three show the same finance-reporting hierarchy."),
    dict(id="hcc-p3", level="leaf", dimensions={"Line": "R&D — salaries & wages"}, metric="Q4 R&D Hires", current=140, proposed=120, confidence=0.63, rationale="R&D requisitions approved for Q4 are 120 against 140 in the plan. Aligning the plan lowers Q4 R&D S&W by about $2.1M; cost per head stays at the USD rate with the India location premium."),
  ],
  kpis=[
    ("Employees", "~11,500", 3.4, [10.9, 11.0, 11.1, 11.2, 11.4, 11.5], None),
    ("Unmapped Cost Centers", "4", 0.0, [1, 0, 2, 3, 1, 4], None),
    ("Dimension Import from Workday", "Daily", 0.0, [1, 1, 1, 1, 1, 1], None),
    ("Salaries & Wages (last 7 actual months)", "", 3.1, [1.62, 1.64, 1.66, 1.68, 1.7, 1.72], "annual"),
  ],
  anomalies=[
    ("hcc-anom-1", "hcc-new", 2, "HIGH", "4 new cost centers from Workday Financials have no planning mapping. Their S&W sits outside every function until a user maps them.", 1.0),
    ("hcc-anom-2", "hcc-ga", 4, "MEDIUM", "A G&A cost center moved to a new regional rollup in Adaptive but not in Snowcast. Apply the change with the Excel template upload.", 1.0),
  ],
  insight="Entity and cost center are defined in Workday Financials. Adaptive imports them daily through its integration, along with other dimensions used across modeled and standard sheets, and keeps alternate rollups of entity and cost center for finance reporting. SnowPlan takes the structure from an ad hoc Adaptive export; when a new entity or cost center appears it flags it, and a user maps it to the planning table. Snowcast and the BvA app also start from an Adaptive export; because alternate hierarchies do not live in Workday, they will be maintained manually or with an Excel template upload for bulk changes. The headcount studio can be shared by the end of December.",
  recommend="Map the 4 flagged cost centers before the hiring-plan review and push this quarter's 12 rollup changes to Snowcast and the BvA app with one Excel template upload."),
]


def js(s):
    return json.dumps(s, ensure_ascii=False)


def num(n):
    return f"{n:_}" if isinstance(n, int) else repr(n)


def tmpl(s):
    if "`" in s or "${" in s:
        raise SystemExit(f"template-literal unsafe text: {s[:60]}")
    return "`" + s + "`"


def build(m):
    src = open(SRC, encoding="utf-8").read().split("\n")

    def idx(pred, start=0):
        for i in range(start, len(src)):
            if pred(src[i]):
                return i
        raise SystemExit(f"{m['dir']}: anchor not found")

    p = m["slug"]
    # constants
    for name, val in (("MODULE_SLUG", "/" + m["dir"]), ("MODULE_TITLE", m["title"]), ("MODULE_SUBTITLE", m["subtitle"]),
                      ("MODULE_AGENT_NAME", m["agent"][0]), ("MODULE_PHASE_NAME", m["agent"][1])):
        i = idx(lambda l, n=name: l.startswith(f"const {n} = "))
        src[i] = f"const {name} = {js(val)};"
    # rows
    r0 = idx(lambda l: l.startswith("const MODULE_ROWS"))
    r1 = idx(lambda l: l == "];", r0)
    src[r0 + 1:r1] = [
        f'  {{ id: {js(rid)}, label: {js(lab)}, baseValue: {num(base)}, seasonality: [{",".join(f"{s:.3f}" for s in sea)}], aiRationale: {js(rat)} }},'
        for rid, lab, base, sea, rat in m["rows"]]
    # KPIs — explicit values; "stock"/"annual" KPIs are computed from the grid rows
    k0 = idx(lambda l: l.startswith("const MODULE_KPIS"))
    k1 = idx(lambda l: l == "];", k0)
    src[k0:k1 + 1] = ["const MODULE_KPIS: Array<{ label: string; value: string; delta: number; sparkData: number[]; calc?: \"stock\" | \"annual\" }> = ["] + [
        f'  {{ label: {js(lab)}, value: {js(val)}, delta: {d}, sparkData: [{",".join(str(x) for x in sp)}]{", calc: " + js(calc) if calc else ""} }},'
        for lab, val, d, sp, calc in m["kpis"]] + ["];"]
    # chart series = all row labels
    c = idx(lambda l: l.startswith("const MODULE_CHART_SERIES"))
    src[c] = f"const MODULE_CHART_SERIES: string[] = {js([r[1] for r in m['rows']])};"
    c = idx(lambda l: l.startswith("const MODULE_CHART_DEFAULT"))
    src[c] = f'const MODULE_CHART_DEFAULT: ChartType = {js(m["chart"])} as ChartType;'
    i = idx(lambda l: l.startswith("const MODULE_INSIGHT"))
    src[i] = f"const MODULE_INSIGHT = {tmpl(m['insight'])};"
    i = idx(lambda l: l.startswith("const MODULE_RECOMMENDATION"))
    src[i] = f"const MODULE_RECOMMENDATION = {tmpl(m['recommend'])};"
    # proposals
    p0 = idx(lambda l: l.startswith("const MODULE_PROPOSALS"))
    p1 = idx(lambda l: l == "];", p0)
    src[p0 + 1:p1] = [
        f'  {{ id: {js(q["id"])}, level: {js(q["level"])}, dimensions: {js(q["dimensions"])}, metric: {js(q["metric"])}, current_value: {q["current"]}, proposed_value: {q["proposed"]}, confidence: {q["confidence"]:.2f}, rationale: {js(q["rationale"])}, status: "pending" }},'
        for q in m["proposals"]]
    # tabs
    for n, lab in enumerate(m["tabs"], 1):
        i = idx(lambda l, n=n: "{{MODULE_TAB_%d_LABEL}}" % n in l)
        src[i] = src[i].replace("{{MODULE_TAB_%d_LABEL}}" % n, lab)
    # KPI computation
    a = idx(lambda l: l.startswith("  const kpiValues = useMemo(() => {"))
    b = idx(lambda l: l.startswith("  }, [rows, periods]);"), a)
    src[a:b + 1] = [
        "  const kpiValues = useMemo(() => {",
        "    const totalRow = rows.find(r => r.isGroup);",
        "    const actualPeriods = periods.filter(p => p.isActual);",
        "    const lastActual = actualPeriods[actualPeriods.length - 1];",
        "    const last = lastActual && totalRow ? totalRow.values[lastActual.key] || 0 : 0;",
        "    const last12 = actualPeriods.slice(-12).reduce((s, p) => s + (totalRow?.values[p.key] || 0), 0);",
        "    const fmt = (v: number) => Math.abs(v) >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : `$${(v / 1e6).toFixed(1)}M`;",
        "    return MODULE_KPIS.map(kpi => {",
        "      const value = kpi.calc === \"stock\" ? fmt(last) : kpi.calc === \"annual\" ? fmt(last12) : kpi.value;",
        "      return { label: kpi.label, value, delta: kpi.delta, sparkData: kpi.sparkData, status: (kpi.delta >= 0 ? \"positive\" : \"negative\") as \"positive\" | \"negative\" };",
        "    });",
        "  }, [rows, periods]);",
    ]
    # anomalies
    a = idx(lambda l: l.startswith("  const anomalies: DetectedAnomaly[] = useMemo(() => {"))
    b = idx(lambda l: l.startswith("  }, [periods, rows]);"), a)
    body = ["  const anomalies: DetectedAnomaly[] = useMemo(() => {",
            "    const fp = periods.filter(p => !p.isActual);",
            "    if (fp.length < 5) return [];"]
    for n, (aid, row, k, sev, desc, f) in enumerate(m["anomalies"]):
        body.append(f"    const r{n} = rows.find(r => r.id === {js(row)});")
    body.append("    return [")
    for n, (aid, row, k, sev, desc, f) in enumerate(m["anomalies"]):
        body.append(f'      {{ id: {js(aid)}, rowId: {js(row)}, periodKey: fp[{k}]?.key || "", severity: {js(sev)}, description: {js(desc)}, suggestedValue: Math.round((r{n}?.values[fp[{k}]?.key] || 0) * {f}) }},')
    body += ["    ];", "  }, [periods, rows]);"]
    src[a:b + 1] = body
    out_s = "\n".join(src)
    out_s = out_s.replace("// {{CURRENCY_CODE}} formatter", "// $ formatter")
    out_s = out_s.replace("`{{CURRENCY_CODE}} ${(v / 1e6).toFixed(0)}M` : `{{CURRENCY_CODE}} ${(v / 1e3).toFixed(0)}K`", "`$${(v / 1e6).toFixed(0)}M` : `$${(v / 1e3).toFixed(0)}K`")
    out_s = out_s.replace("`{{CURRENCY_CODE}} ${(v / 1e6).toFixed(1)}M`", "`$${(v / 1e6).toFixed(2)}M`")
    out_s = out_s.replace("{{CURRENCY_CODE}}", "USD")  # manifest token present in the golden source
    left = re.findall(r"\{\{[A-Z0-9_]+\}\}", out_s)
    if left:
        raise SystemExit(f"{m['dir']}: tokens left {sorted(set(left))}")
    out = f"{DEP}/src/app/{m['dir']}/page.tsx"
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(out_s)
    print("wrote", out)


def register():
    path = f"{DEP}/src/lib/context.tsx"
    s = open(path, encoding="utf-8").read()
    slots = [("trade-promotion", "receipt", "{{INDUSTRY_PAGE_1_LABEL}}", 13), ("rgm", "activity", "{{INDUSTRY_PAGE_2_LABEL}}", 14), ("commodity-indexation", "bar-chart-2", "{{INDUSTRY_PAGE_3_LABEL}}", 15)]
    lines = []
    for n, m in enumerate(MODULES):
        lines.append(f'  {{ id: "{m["dir"]}", label: "{m["label"]}", slug: "/{m["dir"]}", icon: "{m["icon"]}", step: {13 + n}, aiAugmented: true, section: "planning" }},\n')
    first = True
    for old, icon, tok, step in slots:
        line = f'  {{ id: "{old}", label: "{tok}", slug: "/{old}", icon: "{icon}", step: {step}, aiAugmented: true, section: "planning" }},\n'
        if line not in s:
            raise SystemExit(f"slot {old} not found in context.tsx")
        s = s.replace(line, "".join(lines) if first else "", 1)
        first = False
        s = re.sub(r'  "' + re.escape(old) + r'": "[a-z_]+",\n', "", s, count=1)
    ids = " | ".join(f'"{m["dir"]}"' for m in MODULES)
    s = s.replace('"trade-promotion" | "rgm" | "commodity-indexation"', ids, 1)
    anchor = re.search(r'\n(\s*)"?workflow"?: "[a-z_]+",\n', s)
    if not anchor:
        raise SystemExit("PHASE_WRITE_ROLE anchor not found")
    roles = "".join(f'{anchor.group(1)}"{m["dir"]}": "{m["role"]}",\n' for m in MODULES)
    s = s[:anchor.end()] + roles + s[anchor.end():]
    open(path, "w", encoding="utf-8").write(s)
    for old, *_ in slots:
        d = f"{DEP}/src/app/{old}"
        if os.path.isdir(d):
            shutil.rmtree(d)
    tpl = f"{DEP}/src/app/_industry-template"
    if os.path.isdir(tpl):
        shutil.rmtree(tpl)
    print("registered", [m["dir"] for m in MODULES], "— removed CPG slots + _industry-template")


if __name__ == "__main__":
    for m in MODULES:
        build(m)
    register()
