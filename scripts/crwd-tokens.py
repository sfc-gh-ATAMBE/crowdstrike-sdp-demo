#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════
# SDP v5 Phase 4B — manifest-driven token substitution for CrowdStrike
# (Finance org: Adaptive Planning retirement → planning on Snowflake).
# Modeled on the Configurator's deploy-heppner-tokens.py.
#
# Snowhouse note: the deploying role (AI_FDE_ADMIN_RL) can create schemas in
# AI_FDE but not databases, so the template's {{DB_NAME}}.PUBLIC and
# {{DB_NAME}}.CANVAS schemas are repointed to AI_FDE.SDP_CRWD and
# AI_FDE.SDP_CRWD_CANVAS before the literal token pass.
#
# Top line is public (CrowdStrike FY2026 10-K); everything below it is SYNTHETIC.
# Usage: python3 scripts/crwd-tokens.py   (idempotent; run from repo root)
# ═══════════════════════════════════════════════════════════════
import glob, json, os, re

DEP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = "AI_FDE"
SCHEMA = "SDP_CRWD"
CANVAS = "SDP_CRWD_CANVAS"

ENTITIES = ["CrowdStrike, Inc. (US)", "CrowdStrike Ireland Ltd", "CrowdStrike UK Ltd", "CrowdStrike Japan G.K.",
            "CrowdStrike Australia Pty", "CrowdStrike India Pvt Ltd"]
CATEGORIES = ["Endpoint & Core Platform", "Cloud Security", "Next-Gen Identity", "Next-Gen SIEM & Data",
              "Exposure Management & IT", "Professional Services"]
CONTRACTS = ["Falcon Flex", "Module Subscription", "Falcon Complete (MDR)", "Falcon Go (SMB)", "Incident Response & Services"]
CHANNELS = ["Direct", "Channel Partners & MSSP", "Cloud Marketplaces", "Snowflake Marketplace", "OEM & Alliances"]
REGIONS = ["Americas", "EMEA", "APJ"]
SEGMENTS = ["Enterprise", "Commercial", "Public Sector", "SMB"]

# Synthetic intelligence signals — storyline for the Adaptive → Snowflake planning move
SIGNALS = [
    ("Net new ARR pacing to $1.27B, ahead of plan",
     "SDP ARR model — bookings and renewals from CRM (synthetic data)",
     "Q3 FY27 ending ARR is $6.06B. Next-Gen SIEM and Cloud Security added $118M of net new ARR in the quarter; gross retention held at 97%."),
    ("Adaptive load ties to Workday after month-end",
     "SDP Adaptive load check — Workday vs Adaptive comparison report (synthetic data)",
     "Actuals load into bottom-level input intersections (GL account > cost center > month); formulas stay on. After accounting finalises postings, the comparison report flags 3 cost centers out of tolerance."),
    ("Q3 forecast operating margin 24.6%, 20 bps above budget",
     "SDP Q3 Forecast (9+3) vs Budget",
     "Revenue lands at $5.92B. Cloud and data platform cost per billion events fell 6%, offsetting the SIEM ingestion ramp; S&M stays at 31% of revenue."),
    ("LRP re-run finishes in under 5 minutes",
     "SDP LRP engine — one-way 9-level calculation chain (synthetic data)",
     "Headcount → cost per head and expense → allocations → P&L by entity, then the consolidated annual balance sheet and FCF in one pass. Interest is an input from Google Sheets by fiscal year and entity, so nothing loops back."),
    ("GBP +5% toggle adds $6.25M to UK opex",
     "SDP LRP FX — Bloomberg forward curves by forecast version (synthetic data)",
     "£100M of UK entity opex at the 1.25 forward rate is $125.0M; at 1.3125 it is $131.25M. The forward curve is versioned with each forecast, so prior versions keep their rates for comparison."),
]

def pad(vals, n):
    return [vals[min(i, len(vals) - 1)] for i in range(n)]

T = {
    "{{COMPANY_FULL}}": "CrowdStrike Holdings, Inc.",
    "{{COMPANY_SHORT}}": "CrowdStrike",
    "{{CFO_NAME}}": "Finance Leadership",
    "{{CFO_TITLE}}": "Office of the CFO",
    "{{DB_NAME}}": DB,
    "{{INDUSTRY_DESCRIPTION}}": "AI-native cybersecurity platform — Falcon subscriptions plus professional services",
    "{{PXQ_VOLUME_LABEL}}": "Subscription Customers",
    "{{PXQ_PRICE_LABEL}}": "ARR per Customer",
    "{{PXQ_PRICE_UNIT}}": "USD/customer/yr",
    "{{KPI_4_LABEL}}": "Free Cash Flow Margin",
    "{{DIMENSION_COUNT}}": "5",
    "{{DIM_5_NAME}}": "Customer Segment",
    "{{DIM_6_NAME}}": "Customer Segment",
    "{{CURRENCY_CODE}}": "USD",
    "{{AGENT_1_NAME}}": "ARR & Revenue Agent",
    "{{AGENT_2_NAME}}": "Adaptive Reconciliation Agent",
    "{{AGENT_3_NAME}}": "Close & Controls Agent",
    "{{COMMODITY_1}}": "Cloud Compute Rate",
    "{{COMMODITY_2}}": "Telemetry Storage",
    "{{SITE_1}}": "Austin, TX (HQ)",
    "{{SITE_2}}": "Cork, Ireland",
    "{{SITE_3}}": "Pune, India",
    "{{PRODUCT_SKU_1}}": "Falcon Flex — Enterprise Commitment",
    "{{PRODUCT_SKU_2}}": "Falcon Next-Gen SIEM — 10 TB/day",
    "{{PRODUCT_SKU_3}}": "Falcon Complete — Managed Endpoint",
    "{{SLIDER_1_ID}}": "nnarr", "{{SLIDER_1_LABEL}}": "Net New ARR Growth (%)",
    "{{SLIDER_2_ID}}": "grr", "{{SLIDER_2_LABEL}}": "Gross Retention (%)",
    "{{SLIDER_3_ID}}": "flex", "{{SLIDER_3_LABEL}}": "Falcon Flex Share of New ARR (%)",
    "{{SLIDER_4_ID}}": "sm_pct", "{{SLIDER_4_LABEL}}": "S&M as % of Revenue", "{{SLIDER_4_UNIT}}": "%",
    "{{AUDIT_SAMPLE_BU_2}}": CATEGORIES[1],
}
for i, v in enumerate(pad(CATEGORIES, 6)): T[f"{{{{BU_{i+1}_NAME}}}}"] = v
for i, v in enumerate(pad(ENTITIES, 6)): T[f"{{{{ENTITY_{i+1}}}}}"] = v
for i, v in enumerate(pad(CONTRACTS, 6)): T[f"{{{{CATEGORY_{i+1}}}}}"] = v; T[f"{{{{PRODUCT_{i+1}}}}}"] = v
for i, v in enumerate(pad(CHANNELS, 6)): T[f"{{{{CHANNEL_{i+1}}}}}"] = v
for i, v in enumerate(pad(REGIONS, 3)): T[f"{{{{REGION_{i+1}}}}}"] = v
for i, v in enumerate(pad(SEGMENTS, 7)): T[f"{{{{DIM_5_{i+1}}}}}"] = v
for i, v in enumerate(pad(SEGMENTS, 4)): T[f"{{{{DIM_6_{i+1}}}}}"] = v
for i, v in enumerate(ENTITIES[:3]): T[f"{{{{DIM_PRIMARY_{i+1}}}}}"] = v
for i, v in enumerate(CATEGORIES[:3]): T[f"{{{{DIM_SECONDARY_{i+1}}}}}"] = v
for i, v in enumerate(CONTRACTS[:2]): T[f"{{{{DIM_TERTIARY_{i+1}}}}}"] = v
for i, v in enumerate(CHANNELS[:2]): T[f"{{{{DIM_QUATERNARY_{i+1}}}}}"] = v
for i, (t, s, e) in enumerate(SIGNALS):
    T[f"{{{{SIGNAL_{i+1}_TITLE}}}}"] = t; T[f"{{{{SIGNAL_{i+1}_SOURCE}}}}"] = s; T[f"{{{{SIGNAL_{i+1}_EXCERPT}}}}"] = e

manifest = json.load(open(f"{DEP}/manifest.json", encoding="utf-8"))
missing = [k for k in manifest["tokens"] if k not in T]
if missing:
    raise SystemExit(f"unresolved manifest tokens: {missing}")
for k, v in T.items():
    if '"' in v or "`" in v:
        raise SystemExit(f"value for {k} contains a quote: {v}")

# Schema repoint (DB_NAME.PUBLIC → AI_FDE.SDP_CRWD, DB_NAME.CANVAS → AI_FDE.SDP_CRWD_CANVAS)
SCHEMA_REWRITES = [
    (re.compile(r"\{\{DB_NAME\}\}\.PUBLIC\b"), "{{DB_NAME}}." + SCHEMA),
    (re.compile(r"\{\{DB_NAME\}\}\.CANVAS\b"), "{{DB_NAME}}." + CANVAS),
    (re.compile(r"\}\.PUBLIC\."), "}." + SCHEMA + "."),
    (re.compile(r"\}\.CANVAS\b"), "}." + CANVAS),
    (re.compile(r"\bUSE SCHEMA PUBLIC\b"), "USE SCHEMA " + SCHEMA),
    (re.compile(r"\bUSE SCHEMA CANVAS\b"), "USE SCHEMA " + CANVAS),
]

files = [p for p in glob.glob(f"{DEP}/src/**/*", recursive=True) if p.endswith((".ts", ".tsx"))]
files += glob.glob(f"{DEP}/public/*.svg") + glob.glob(f"{DEP}/db/*.sql") + glob.glob(f"{DEP}/db/*.js")
files += glob.glob(f"{DEP}/db/*.ts") + glob.glob(f"{DEP}/db/snowcanvas/*.sql")
changed = 0
for p in files:
    if not os.path.isfile(p):
        continue
    s = open(p, encoding="utf-8").read(); o = s
    for rx, rep in SCHEMA_REWRITES:
        s = rx.sub(rep, s)
    for k, v in T.items():
        s = s.replace(k, v)
    if s != o:
        open(p, "w", encoding="utf-8").write(s); changed += 1
left = {}
for p in files:
    if os.path.isfile(p):
        for t in re.findall(r"\{\{[A-Z0-9_]+\}\}", open(p, encoding="utf-8").read()):
            if t in manifest["tokens"]:
                left[t] = left.get(t, 0) + 1
print(f"{changed} files changed; manifest tokens remaining: {left or 0}")
