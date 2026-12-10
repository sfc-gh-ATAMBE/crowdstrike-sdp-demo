// ═══════════════════════════════════════════════════════════════
// SAAS / CYBERSECURITY PLATFORM CONFIG — CrowdStrike (Finance org)
// Top line from CrowdStrike public filings (FY2026 10-K / Q4 FY26 release,
// fiscal year ended January 31, 2026):
//   total revenue $4.81B (+22%); ending ARR $5.25B (+24%); net new ARR $1.01B
//   Falcon Flex ending ARR $1.69B; operating cash flow $1.61B; FCF $1.24B
//   cash $5.23B; long-term debt $745.5M; non-GAAP operating income $1.05B
//   FY2027 guidance: revenue $5.87–5.93B, ending ARR $6.47–6.52B
// Operating model is shown non-GAAP (excl. stock-based compensation).
// Everything below the top line is SYNTHETIC demo data.
// ═══════════════════════════════════════════════════════════════

import type { IndustryConfig } from "./industry-config";

const ENTITIES = [
  "CrowdStrike, Inc. (US)",
  "CrowdStrike Ireland Ltd",
  "CrowdStrike UK Ltd",
  "CrowdStrike Japan G.K.",
  "CrowdStrike Australia Pty",
  "CrowdStrike India Pvt Ltd",
];

const BUS = [
  "Endpoint & Core Platform",
  "Cloud Security",
  "Next-Gen Identity",
  "Next-Gen SIEM & Data",
  "Exposure Management & IT",
  "Professional Services",
];

const CONTRACTS = ["Falcon Flex", "Module Subscription", "Falcon Complete (MDR)", "Falcon Go (SMB)", "Incident Response & Services"];
const CHANNELS = ["Direct", "Channel Partners & MSSP", "Cloud Marketplaces", "Snowflake Marketplace", "OEM & Alliances"];
const SEGMENTS = ["Enterprise", "Commercial", "Public Sector", "SMB"];

// Bookings-weighted seasonality (calendar months; fiscal Q4 = Nov–Jan is the largest quarter)
const SUB_SEAS = [1.04, 0.96, 0.97, 0.97, 0.98, 0.99, 1.00, 1.00, 1.01, 1.01, 1.02, 1.05];
const PS_SEAS = [0.95, 0.92, 1.00, 0.98, 1.00, 1.03, 0.99, 0.98, 1.04, 1.06, 1.02, 1.03];

const share = (...v: number[]) => Object.fromEntries(ENTITIES.map((e, i) => [e, v[i]]));

export const CONFIG: IndustryConfig = {
  company: {
    full: "CrowdStrike Holdings, Inc.",
    short: "CrowdStrike",
    hq: "Austin, TX",
    cfo: "Finance Leadership",
    cfoTitle: "Office of the CFO",
  },
  industry: {
    id: "saas",
    tier: "A",
    description: "AI-native cybersecurity platform — Falcon subscriptions (endpoint, cloud, identity, SIEM, exposure management) plus professional services",
    revenueModel: "ARR Waterfall: Beginning ARR + New Logo + Expansion − Contraction − Churn; subscription revenue recognised ratably from ARR",
    cogsModel: "Cloud hosting & data platform + Falcon Complete / support delivery + services delivery (non-GAAP, excl. SBC)",
  },
  currency: { code: "USD", symbol: "$", fxPair: "USD/EUR", fxRate: 0.92 },
  fiscalYear: { currentYear: 2026, actualsLabel: "Actuals", aopLabel: "Budget", reforecastLabel: "Q3 Forecast", priorYearLabel: "Prior Year" },

  dimensions: {
    primary: { label: "Legal Entity", allLabel: "All Entities", values: ENTITIES },
    secondary: { label: "ARR Category", allLabel: "All Categories", values: BUS },
    tertiary: { label: "Contract Type", allLabel: "All Contract Types", values: CONTRACTS },
    quaternary: { label: "Route to Market", allLabel: "All Routes", values: CHANNELS },
    quinary: { label: "Customer Segment", allLabel: "All Segments", values: SEGMENTS },
  },

  pxq: {
    volumeLabel: "Subscription Customers",
    priceLabel: "ARR per Customer",
    priceUnit: "$/customer/yr",
    formula: "Average ARR recognised ratably (Beginning ARR + Net New ARR) / 12",
    streams: [
      { code: "endpoint", label: "Endpoint & Core Platform", share: 0.50 },
      { code: "cloud", label: "Cloud Security", share: 0.165 },
      { code: "identity", label: "Next-Gen Identity", share: 0.095 },
      { code: "siem", label: "Next-Gen SIEM & Data", share: 0.10 },
      { code: "exposure", label: "Exposure Management & IT", share: 0.082 },
      { code: "ps", label: "Professional Services", share: 0.058 },
    ],
  },

  coa: {
    is: [
      { id: "rev", label: "Total Revenue", level: 0, isGroup: true, source: "calc", formula: "Subscription + Professional Services − Credits", children: ["rev-gross", "rev-ded"] },
      { id: "rev-gross", label: "Subscription & Professional Services Revenue", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "rev-ded", label: "Credits, Discounts & Customer Commitments", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cogs", label: "Cost of Revenue", level: 0, isGroup: true, source: "calc", formula: "Cloud & Data Platform + Falcon Complete & Support + Services Delivery", children: ["cogs-mat", "cogs-lab", "cogs-oh"] },
      { id: "cogs-mat", label: "Cloud Hosting & Data Platform", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cogs-lab", label: "Falcon Complete, OverWatch & Support", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cogs-oh", label: "Professional Services Delivery", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "gp", label: "Gross Profit", level: 0, isGroup: true, source: "calc", formula: "Total Revenue − Cost of Revenue", children: ["rev", "cogs"] },
      { id: "gp-pct", label: "Gross Margin %", level: 0, isGroup: false, source: "calc", formula: "Gross Profit / Total Revenue × 100", isPct: true },
      { id: "opex-excl", label: "Operating Expenses", level: 0, isGroup: true, source: "calc", formula: "Sales & Marketing + R&D + G&A", children: ["opex-sm", "opex-rd", "opex-ga"] },
      { id: "opex-sm", label: "Sales & Marketing", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "opex-rd", label: "Research & Development", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "opex-ga", label: "General & Administrative", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "ebitda", label: "EBITDA", level: 0, isGroup: true, source: "calc", formula: "Gross Profit − Operating Expenses", children: ["gp", "opex-excl"] },
      { id: "ebitda-pct", label: "EBITDA Margin %", level: 0, isGroup: false, source: "calc", formula: "EBITDA / Total Revenue × 100", isPct: true },
      { id: "da", label: "Depreciation & Amortization", level: 0, isGroup: true, source: "calc", formula: "Capitalised Software + Data Centre Equipment + Acquired Intangibles", children: ["da-plants", "da-facilities", "da-tech"] },
      { id: "da-plants", label: "Capitalised Internal-Use Software", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "da-facilities", label: "Data Centre & Office Equipment", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "da-tech", label: "Acquired Intangibles", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "ebit", label: "Operating Income (non-GAAP)", level: 0, isGroup: true, source: "calc", formula: "EBITDA − D&A", children: ["ebitda", "da"] },
      { id: "ebit-pct", label: "Operating Margin %", level: 0, isGroup: false, source: "calc", formula: "Operating Income / Total Revenue × 100", isPct: true },
      { id: "nonop", label: "Net Financial Items", level: 0, isGroup: true, source: "calc", formula: "Interest Income − Interest Expense + FX & Other", children: ["nonop-ii", "nonop-ie", "nonop-oth"] },
      { id: "nonop-ii", label: "Interest Income on Cash & Investments", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "nonop-ie", label: "Interest Expense (Senior Notes)", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "nonop-oth", label: "FX Remeasurement & Other", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "ebt", label: "Income Before Taxes", level: 0, isGroup: true, source: "calc", formula: "Operating Income + Net Financial Items", children: ["ebit", "nonop"] },
      { id: "tax", label: "Provision for Income Taxes", level: 0, isGroup: false, source: "gl", formula: "" },
      { id: "ni", label: "Net Income", level: 0, isGroup: true, source: "calc", formula: "Income Before Taxes − Taxes", children: ["ebt", "tax"] },
      { id: "ni-pct", label: "Net Margin %", level: 0, isGroup: false, source: "calc", formula: "Net Income / Total Revenue × 100", isPct: true },
    ],
    bs: [
      { id: "bs-assets", label: "Total Assets", level: 0, isGroup: true, source: "calc", formula: "Current Assets + Non-Current Assets", children: ["bs-ca", "bs-nca"] },
      { id: "bs-ca", label: "Current Assets", level: 1, isGroup: true, source: "calc", formula: "Cash + Receivables + Deferred Contract Costs + Prepaids", children: ["bs-cash", "bs-ar", "bs-inv", "bs-prepaid"] },
      { id: "bs-cash", label: "Cash, Equivalents & Short-Term Investments", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-ar", label: "Accounts Receivable, net", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-inv", label: "Deferred Contract Acquisition Costs (current)", level: 2, isGroup: true, source: "calc", formula: "Commissions + Partner Fees + Other", children: ["bs-inv-rm", "bs-inv-wip", "bs-inv-fg"] },
      { id: "bs-inv-rm", label: "Deferred Sales Commissions", level: 3, isGroup: false, source: "gl", formula: "" },
      { id: "bs-inv-wip", label: "Deferred Partner & Marketplace Fees", level: 3, isGroup: false, source: "gl", formula: "" },
      { id: "bs-inv-fg", label: "Other Deferred Contract Costs", level: 3, isGroup: false, source: "gl", formula: "" },
      { id: "bs-prepaid", label: "Prepaid Expenses & Other", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-nca", label: "Non-Current Assets", level: 1, isGroup: true, source: "calc", formula: "PP&E + Accum. Depreciation + Goodwill & Intangibles + Other", children: ["bs-ppe-gross", "bs-accum-dep", "bs-intangibles", "bs-other-nca"] },
      { id: "bs-ppe-gross", label: "Property, Equipment & Capitalised Software (gross)", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-accum-dep", label: "Accumulated Depreciation", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-intangibles", label: "Goodwill & Acquired Intangibles", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-other-nca", label: "Deferred Contract Costs (non-current) & Other", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-liab-eq", label: "Total Liabilities & Equity", level: 0, isGroup: true, source: "calc", formula: "Current Liabilities + Non-Current Liabilities + Equity", children: ["bs-cl", "bs-ncl", "bs-equity"] },
      { id: "bs-cl", label: "Current Liabilities", level: 1, isGroup: true, source: "calc", formula: "Payables + Accrued + Current Debt + Deferred Revenue", children: ["bs-ap", "bs-accrued", "bs-st-debt", "bs-def-rev"] },
      { id: "bs-ap", label: "Accounts Payable", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-accrued", label: "Accrued Expenses & Payroll", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-st-debt", label: "Current Portion of Debt", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-def-rev", label: "Deferred Revenue (current)", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-ncl", label: "Non-Current Liabilities", level: 1, isGroup: true, source: "calc", formula: "Senior Notes + Deferred Tax + Deferred Revenue (non-current)", children: ["bs-lt-debt", "bs-def-tax", "bs-other-ncl"] },
      { id: "bs-lt-debt", label: "Senior Notes (long-term)", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-def-tax", label: "Deferred Tax Liabilities", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-other-ncl", label: "Deferred Revenue (non-current) & Lease Liabilities", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-equity", label: "Stockholders' Equity", level: 1, isGroup: true, source: "calc", formula: "APIC + Retained Earnings + AOCI", children: ["bs-share-cap", "bs-retained", "bs-oci"] },
      { id: "bs-share-cap", label: "Additional Paid-in Capital", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-retained", label: "Accumulated Deficit / Retained Earnings", level: 2, isGroup: false, source: "gl", formula: "" },
      { id: "bs-oci", label: "AOCI (incl. Cumulative Translation Adjustment)", level: 2, isGroup: false, source: "gl", formula: "" },
    ],
    cf: [
      { id: "cfo", label: "Cash Flow from Operating Activities", level: 0, isGroup: true, source: "calc", formula: "NI + D&A + Working Capital", children: ["cf-ni", "cf-da", "cf-dar", "cf-dinv", "cf-dap", "cf-dwc"] },
      { id: "cf-ni", label: "Net Income", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-da", label: "Depreciation & Amortization (add-back)", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-dar", label: "Change in Accounts Receivable", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-dinv", label: "Change in Deferred Contract Costs", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-dap", label: "Change in Payables & Accruals", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-dwc", label: "Change in Deferred Revenue & Other", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cfi", label: "Cash Flow from Investing Activities", level: 0, isGroup: true, source: "calc", formula: "CapEx + Investments + Acquisitions", children: ["cf-capex", "cf-disposals", "cf-acq"] },
      { id: "cf-capex", label: "Purchases of PP&E & Capitalised Software", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-disposals", label: "Net Investment Purchases / Maturities", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-acq", label: "Acquisitions, net of Cash", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cff", label: "Cash Flow from Financing Activities", level: 0, isGroup: true, source: "calc", formula: "Debt + Share Repurchases + Employee Equity", children: ["cf-debt", "cf-equity", "cf-div"] },
      { id: "cf-debt", label: "Debt Activity", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-equity", label: "Share Repurchases", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-div", label: "Employee Stock Plans, net", level: 1, isGroup: false, source: "gl", formula: "" },
      { id: "cf-net", label: "Net Change in Cash", level: 0, isGroup: true, source: "calc", formula: "CFO + CFI + CFF", children: ["cfo", "cfi", "cff"] },
      { id: "cf-beg-cash", label: "Beginning Cash", level: 0, isGroup: false, source: "gl", formula: "" },
      { id: "cf-end-cash", label: "Ending Cash", level: 0, isGroup: true, source: "calc", formula: "Net Change + Beginning Cash", children: ["cf-net", "cf-beg-cash"] },
      { id: "fcf", label: "Free Cash Flow", level: 0, isGroup: true, source: "calc", formula: "CFO + CapEx", children: ["cfo", "cf-capex"] },
    ],
    statistical: [
      { id: "stat-arr", label: "Ending ARR", level: 0, isGroup: false, source: "gl", formula: "" },
      { id: "stat-nnarr", label: "Net New ARR", level: 0, isGroup: false, source: "calc", formula: "Ending ARR − Beginning ARR" },
      { id: "stat-flex-arr", label: "Falcon Flex ARR", level: 0, isGroup: false, source: "gl", formula: "" },
      { id: "stat-nrr", label: "Net Revenue Retention %", level: 0, isGroup: false, source: "calc", formula: "(Begin ARR + Expansion − Contraction − Churn) / Begin ARR", isPct: true },
      { id: "stat-grr", label: "Gross Revenue Retention %", level: 0, isGroup: false, source: "calc", formula: "(Begin ARR − Contraction − Churn) / Begin ARR", isPct: true },
      { id: "stat-customers", label: "Subscription Customers", level: 0, isGroup: false, source: "gl", formula: "" },
      { id: "stat-rpo", label: "Remaining Performance Obligations", level: 0, isGroup: false, source: "gl", formula: "" },
      { id: "stat-hc", label: "Ending Headcount", level: 0, isGroup: false, source: "gl", formula: "" },
    ],
  },

  cogs: {
    categories: [
      { code: "cogs-cloud", label: "Cloud Hosting & Data Platform", share: 0.46, driver: "Telemetry events ingested × cost per billion events" },
      { code: "cogs-mdr", label: "Falcon Complete & OverWatch", share: 0.24, driver: "Managed endpoints × analyst coverage ratio" },
      { code: "cogs-support", label: "Customer Support", share: 0.12, driver: "Support FTEs × loaded cost" },
      { code: "cogs-ps", label: "Professional Services Delivery", share: 0.14, driver: "Billable consultants × utilisation" },
      { code: "cogs-3p", label: "Third-Party Threat Intel & Licences", share: 0.04, driver: "Subscription revenue × third-party %" },
    ],
    totalPct: 0.215,
  },

  opex: {
    costCenters: [
      { code: "5100", label: "Sales — Enterprise & Public Sector", glRange: "5100-5199", hcLines: [{ label: "Account Executives & SEs", baseCost: 720_000_000, headcount: 3_400 }], nonHcLines: [{ label: "Commission Amortisation", baseCost: 310_000_000 }] },
      { code: "5200", label: "Sales — Commercial, Channel & Alliances", glRange: "5200-5299", hcLines: [{ label: "Channel & Commercial Sellers", baseCost: 260_000_000, headcount: 1_500 }], nonHcLines: [{ label: "Partner Programs & MDF", baseCost: 120_000_000 }] },
      { code: "5300", label: "Marketing & Fal.Con", glRange: "5300-5399", hcLines: [{ label: "Marketing Team", baseCost: 95_000_000, headcount: 520 }], nonHcLines: [{ label: "Fal.Con & Events", baseCost: 70_000_000 }, { label: "Demand Generation", baseCost: 85_000_000 }] },
      { code: "6100", label: "R&D — Falcon Platform & AI", glRange: "6100-6199", hcLines: [{ label: "Engineers & Data Scientists", baseCost: 690_000_000, headcount: 3_900 }], nonHcLines: [{ label: "R&D Cloud & Tooling", baseCost: 95_000_000 }] },
      { code: "6200", label: "R&D — Threat Intelligence & Research", glRange: "6200-6299", hcLines: [{ label: "Threat Researchers", baseCost: 115_000_000, headcount: 700 }], nonHcLines: [{ label: "Research Infrastructure", baseCost: 20_000_000 }] },
      { code: "7100", label: "G&A — Finance, Legal, People & IT", glRange: "7100-7199", hcLines: [{ label: "G&A Staff", baseCost: 230_000_000, headcount: 1_450 }], nonHcLines: [{ label: "Professional Fees & Audit", baseCost: 55_000_000 }, { label: "Business Systems (incl. planning)", baseCost: 40_000_000 }] },
    ],
    totalPct: 0.535,
  },

  capex: {
    categories: [
      { label: "Data Centre & Cloud Capacity", annualAmount: 210_000_000, depreciationYears: 5 },
      { label: "Capitalised Internal-Use Software", annualAmount: 120_000_000, depreciationYears: 3 },
      { label: "Offices & Leasehold Improvements", annualAmount: 45_000_000, depreciationYears: 10 },
    ],
    openingGross: 1_950_000_000,
    openingAccumDepr: 920_000_000,
  },

  financials: {
    baseRevenue: 4_810_000_000,
    targetRevenue: 5_900_000_000,
    aopCogsPct: 0.215,
    aopOpexPct: 0.535,
    aopGrossMarginPct: 0.785,
    effectiveTaxRate: 0.17,
    tradeDeductionPct: 0.006,
    buRevenues: {
      "Endpoint & Core Platform": 2_405_000_000,
      "Cloud Security": 794_000_000,
      "Next-Gen Identity": 457_000_000,
      "Next-Gen SIEM & Data": 481_000_000,
      "Exposure Management & IT": 394_000_000,
      "Professional Services": 279_000_000,
    },
    buCogsPct: { "Endpoint & Core Platform": 0.18, "Cloud Security": 0.22, "Next-Gen Identity": 0.17, "Next-Gen SIEM & Data": 0.29, "Exposure Management & IT": 0.19, "Professional Services": 0.68 },
    buOpexPct: { "Endpoint & Core Platform": 0.51, "Cloud Security": 0.56, "Next-Gen Identity": 0.58, "Next-Gen SIEM & Data": 0.60, "Exposure Management & IT": 0.57, "Professional Services": 0.18 },
    buDaPct: { "Endpoint & Core Platform": 0.03, "Cloud Security": 0.035, "Next-Gen Identity": 0.035, "Next-Gen SIEM & Data": 0.04, "Exposure Management & IT": 0.03, "Professional Services": 0.01 },
    buEntityShares: {
      "Endpoint & Core Platform": share(0.66, 0.16, 0.06, 0.05, 0.04, 0.03),
      "Cloud Security": share(0.70, 0.14, 0.05, 0.04, 0.04, 0.03),
      "Next-Gen Identity": share(0.68, 0.15, 0.06, 0.04, 0.04, 0.03),
      "Next-Gen SIEM & Data": share(0.72, 0.13, 0.05, 0.04, 0.03, 0.03),
      "Exposure Management & IT": share(0.67, 0.15, 0.06, 0.05, 0.04, 0.03),
      "Professional Services": share(0.62, 0.15, 0.09, 0.05, 0.05, 0.04),
    },
    productShares: {
      "Falcon Flex": 0.33,
      "Module Subscription": 0.41,
      "Falcon Complete (MDR)": 0.12,
      "Falcon Go (SMB)": 0.08,
      "Incident Response & Services": 0.06,
    },
    channelSplits: {
      "Direct": 0.36,
      "Channel Partners & MSSP": 0.44,
      "Cloud Marketplaces": 0.15,
      "Snowflake Marketplace": 0.01,
      "OEM & Alliances": 0.04,
    },
    regionShares: share(0.67, 0.15, 0.06, 0.05, 0.04, 0.03),
    versionMultipliers: { "actuals": 1.000, "aop-fy26": 1.227, "reforecast-q3": 1.235, "prior-year": 0.821, "actuals-fy26": 1.235 },
    buGrowthDeltas: {
      "Endpoint & Core Platform": { "actuals": 0, "aop-fy26": -0.070, "reforecast-q3": -0.075, "prior-year": 0, "actuals-fy26": -0.075 },
      "Cloud Security": { "actuals": 0, "aop-fy26": 0.060, "reforecast-q3": 0.075, "prior-year": 0, "actuals-fy26": 0.075 },
      "Next-Gen Identity": { "actuals": 0, "aop-fy26": 0.080, "reforecast-q3": 0.095, "prior-year": 0, "actuals-fy26": 0.095 },
      "Next-Gen SIEM & Data": { "actuals": 0, "aop-fy26": 0.180, "reforecast-q3": 0.205, "prior-year": 0, "actuals-fy26": 0.205 },
      "Exposure Management & IT": { "actuals": 0, "aop-fy26": 0.070, "reforecast-q3": 0.060, "prior-year": 0, "actuals-fy26": 0.060 },
      "Professional Services": { "actuals": 0, "aop-fy26": -0.120, "reforecast-q3": -0.135, "prior-year": 0, "actuals-fy26": -0.135 },
    },
  },

  bsRatios: { dso: 62, dio: 0, dpo: 25, ppeToRevenue: 0.21, capexToRevenue: 0.078, dividendPct: 0, debtRepaymentPct: 0.0 },

  kpis: {
    primary: [
      { label: "Ending ARR", field: "arr", format: "currency", target: 6_495_000_000, ragThresholds: { green: 6_470_000_000, amber: 6_350_000_000 } },
      { label: "Gross Margin", field: "grossMargin", format: "pct", target: 78.5, ragThresholds: { green: 78, amber: 76 } },
      { label: "Operating Margin (non-GAAP)", field: "ebitMargin", format: "pct", target: 24.4, ragThresholds: { green: 24, amber: 22 } },
      { label: "Free Cash Flow Margin", field: "fcfMargin", format: "pct", target: 27, ragThresholds: { green: 26, amber: 23 } },
    ],
    secondary: [
      { label: "Net New ARR", field: "nnarr", format: "currency" },
      { label: "Falcon Flex ARR", field: "flexArr", format: "currency" },
      { label: "Gross Retention", field: "grr", format: "pct" },
      { label: "Rule of 40", field: "ruleOf40", format: "number" },
    ],
  },

  seasonality: {
    revenue: SUB_SEAS,
    byBu: {
      "Endpoint & Core Platform": SUB_SEAS,
      "Cloud Security": SUB_SEAS,
      "Next-Gen Identity": SUB_SEAS,
      "Next-Gen SIEM & Data": SUB_SEAS,
      "Exposure Management & IT": SUB_SEAS,
      "Professional Services": PS_SEAS,
    },
  },

  scenarios: {
    baseRevenue: 4_810_000_000,
    sliders: [
      { id: "nnarr", label: "Net New ARR Growth", unit: "%", min: -20, max: 40, default: 22, step: 1 },
      { id: "grr", label: "Gross Retention", unit: "%", min: 90, max: 99, default: 97, step: 0.5 },
      { id: "flex", label: "Falcon Flex Share of New ARR", unit: "%", min: 20, max: 80, default: 50, step: 5 },
      { id: "sm_pct", label: "S&M as % of Revenue", unit: "%", min: 25, max: 40, default: 31, step: 0.5 },
    ],
    presets: [
      { name: "Conservative", description: "Slower Flex conversion and a softer public-sector quarter", values: { nnarr: 8, grr: 96, flex: 35, sm_pct: 30 } },
      { name: "Base Case", description: "Q3 forecast assumptions", values: { nnarr: 22, grr: 97, flex: 50, sm_pct: 31 } },
      { name: "Aggressive", description: "Flex re-ups and SIEM displacement accelerate", values: { nnarr: 32, grr: 97.5, flex: 65, sm_pct: 33 } },
    ],
  },

  agents: {
    commandCenter: { name: "CrowdStrike Finance Command Center", greeting: "I'm the finance command center agent. Ask me about ARR, net new ARR, margin, free cash flow, or where the Snowflake plan and Adaptive disagree.", capabilities: ["ARR and net new ARR vs plan", "Free cash flow and Rule of 40", "Entity three-statement and cash", "Adaptive-to-Snowflake reconciliation status"] },
    revenue: { name: "ARR & Revenue Advisor", greeting: "I'm the ARR advisor. I can break the ARR waterfall into new logo, expansion, contraction and churn by category, entity and Falcon Flex.", capabilities: ["ARR waterfall by category", "Falcon Flex conversion and re-up", "Subscription revenue recognised from ARR", "Retention by segment"] },
    cost: { name: "Cost of Revenue Advisor", greeting: "I'm the cost of revenue advisor. I can analyse cloud and data platform cost per event, Falcon Complete delivery cost and services margin.", capabilities: ["Cloud cost per billion events", "SIEM data ingestion cost", "Falcon Complete analyst coverage", "Services utilisation"] },
    workforce: { name: "Headcount & Cost Center Advisor", greeting: "I'm the headcount advisor. I can analyse hiring plans by cost center and entity, and check that shared cost centers are in sync across planning apps.", capabilities: ["Hiring plan vs actual by cost center", "Fully loaded cost by entity and currency", "Shared cost-center dimension sync", "Open requisitions and start dates"] },
    scenario: { name: "ARR & Margin Scenario Planner", greeting: "I'm the scenario planner. I can model net new ARR, gross retention, Falcon Flex mix and sales investment against Rule of 40.", capabilities: ["Net new ARR sensitivity", "Gross retention scenarios", "Flex mix impact on revenue timing", "S&M investment vs operating margin"] },
  },

  versions: [
    { id: 1, label: "Actuals", type: "ACTUALS", locked: true, switchoverPeriod: null, status: "system", editable: false },
    { id: 2, label: "Budget", type: "TARGET", locked: true, switchoverPeriod: null, status: "locked", editable: false },
    { id: 3, label: "Q3 Forecast", type: "FORECAST", locked: false, switchoverPeriod: "2026-11", status: "active", editable: true },
  ],

  headcount: {
    baseHc: 11_470,
    avgCostPerFte: 186_000,
    roles: [
      { label: "Engineers & Data Scientists", count: 3_900, costPerFte: 205_000 },
      { label: "Account Executives & SEs", count: 3_400, costPerFte: 230_000 },
      { label: "Channel & Commercial Sellers", count: 1_500, costPerFte: 175_000 },
      { label: "Threat Researchers", count: 700, costPerFte: 190_000 },
      { label: "Marketing", count: 520, costPerFte: 165_000 },
      { label: "G&A (Finance, Legal, People, IT)", count: 1_450, costPerFte: 160_000 },
    ],
  },

  intercompany: {
    flows: [
      { fromEntity: "CrowdStrike Ireland Ltd", toEntity: "CrowdStrike, Inc. (US)", amount: 420_000_000, description: "IP licence and cost-share royalty" },
      { fromEntity: "CrowdStrike India Pvt Ltd", toEntity: "CrowdStrike, Inc. (US)", amount: 95_000_000, description: "R&D services (cost-plus)" },
    ],
  },

  pxqData: {
    "Endpoint & Core Platform": { monthlyVolume: 29_500, unitPrice: 6_795, seasonality: SUB_SEAS },
    "Cloud Security": { monthlyVolume: 9_800, unitPrice: 6_750, seasonality: SUB_SEAS },
    "Next-Gen Identity": { monthlyVolume: 7_400, unitPrice: 5_145, seasonality: SUB_SEAS },
    "Next-Gen SIEM & Data": { monthlyVolume: 4_100, unitPrice: 9_775, seasonality: SUB_SEAS },
    "Exposure Management & IT": { monthlyVolume: 8_600, unitPrice: 3_818, seasonality: SUB_SEAS },
    "Professional Services": { monthlyVolume: 1_550, unitPrice: 15_000, seasonality: PS_SEAS },
  },

  entityMetadata: {
    "CrowdStrike, Inc. (US)": { currency: "USD", region: "Americas", legalSuffix: "Inc." },
    "CrowdStrike Ireland Ltd": { currency: "EUR", region: "EMEA", legalSuffix: "Ltd" },
    "CrowdStrike UK Ltd": { currency: "GBP", region: "EMEA", legalSuffix: "Ltd" },
    "CrowdStrike Japan G.K.": { currency: "JPY", region: "APJ", legalSuffix: "G.K." },
    "CrowdStrike Australia Pty": { currency: "AUD", region: "APJ", legalSuffix: "Pty Ltd" },
    "CrowdStrike India Pvt Ltd": { currency: "INR", region: "APJ", legalSuffix: "Pvt Ltd" },
  },

  buEntity: {
    "Endpoint & Core Platform": "CrowdStrike, Inc. (US)",
    "Cloud Security": "CrowdStrike, Inc. (US)",
    "Next-Gen Identity": "CrowdStrike, Inc. (US)",
    "Next-Gen SIEM & Data": "CrowdStrike, Inc. (US)",
    "Exposure Management & IT": "CrowdStrike Ireland Ltd",
    "Professional Services": "CrowdStrike, Inc. (US)",
  },
  buProducts: {
    "Endpoint & Core Platform": ["Falcon Flex", "Module Subscription", "Falcon Go (SMB)"],
    "Cloud Security": ["Falcon Flex", "Module Subscription"],
    "Next-Gen Identity": ["Falcon Flex", "Module Subscription"],
    "Next-Gen SIEM & Data": ["Falcon Flex", "Module Subscription"],
    "Exposure Management & IT": ["Falcon Flex", "Module Subscription", "Falcon Complete (MDR)"],
    "Professional Services": ["Incident Response & Services"],
  },
  productCategory: {
    "Falcon Flex": "Direct",
    "Module Subscription": "Channel Partners & MSSP",
    "Falcon Complete (MDR)": "Channel Partners & MSSP",
    "Falcon Go (SMB)": "Cloud Marketplaces",
    "Incident Response & Services": "Direct",
  },

  drillDown: {
    entityClients: {
      "CrowdStrike, Inc. (US)": ["Fortune 100 Financial Services", "US Federal Civilian Agency", "Global Retailer", "Healthcare System", "State Government"],
      "CrowdStrike Ireland Ltd": ["European Bank", "German Manufacturer", "Pan-EU Telecom", "Nordic Energy Utility"],
      "CrowdStrike UK Ltd": ["UK Insurer", "UK Public Sector Body", "Retail Bank"],
      "CrowdStrike Japan G.K.": ["Japanese Automaker", "Electronics Conglomerate", "Trading House"],
      "CrowdStrike Australia Pty": ["Australian Bank", "Mining Group", "Federal Agency"],
      "CrowdStrike India Pvt Ltd": ["IT Services Major", "Private Bank", "Pharma Exporter"],
    },
    invoicePrefix: "INV",
    documentTypes: ["Falcon Flex Order Form", "Module Subscription Order", "Marketplace Private Offer", "MSSP Usage Statement", "Services SOW"],
  },

  narrative: {
    demoScript: {
      commandCenter: "This is the CrowdStrike finance command center: $5.25B of ending ARR and $4.81B of FY26 revenue, with the plan, actuals and the Adaptive comparison all reading the same governed data in Snowflake.",
      revenue: "Revenue planning starts from ARR: beginning ARR plus new logo and expansion, less contraction and churn, by category and entity. Subscription revenue is recognised ratably from that ARR, so the revenue plan cannot drift from the ARR plan.",
      cogs: "Cost of revenue is the cloud and data platform, Falcon Complete and support delivery, and services. SIEM data ingestion is the fastest-growing cost line and is planned per billion events.",
      opex: "Operating expenses follow shared cost centers: sales, channel and alliances, marketing and Fal.Con, R&D for the platform and threat research, and G&A. Entity and cost center come from Workday Financials daily; alternate rollups for finance reporting are maintained in the planning layer.",
      headcount: "About 11,500 employees across six legal entities and five currencies. The hiring plan is by cost center and entity; in the LRP, cost per head is in USD with entity-level location premiums.",
      capex: "Capex is data centre and cloud capacity, capitalised internal-use software and offices, about 8% of revenue.",
      financialStatements: "The LRP runs one way: the P&L by entity first, then a consolidated annual USD balance sheet and FCF in a single pass. Interest income and expense are inputs by fiscal year and entity, so there is no circular calculation and no CTA.",
      scenarios: "Four drivers: net new ARR growth, gross retention, Falcon Flex share of new ARR and sales investment. Rule of 40 is the constraint the sliders trade against.",
      consolidation: "Consolidation across six entities in five currencies, with the Irish IP licence royalty and Indian R&D services eliminated.",
    },
    cfoAdvisorSignals: [
      "Q3 FY27 ending ARR $6.06B; net new ARR is pacing to $1.27B for the year, ahead of the $1.25B plan",
      "Falcon Flex ARR $2.80B (46% of ARR); re-ups average 1.9x the original commitment",
      "The Workday vs Adaptive comparison report flags 3 cost centers out of tolerance after month-end postings",
      "LRP re-run finishes in under 5 minutes (interest on cash to retained earnings); a full run takes about 40 seconds",
      "A GBP +5% toggle on the Bloomberg forward curve adds $6.25M to UK opex (£100M at 1.25 → 1.3125)",
    ],
    competitivePositioning: [
      "vs Workday Adaptive Planning: forecast changes are native in Snowflake, so the plan is live without waiting for an export",
      "vs Anaplan: built on standard SQL tables and versioned code, so finance and IT can both change it",
      "vs Excel: one shared entity and cost-center dimension for every planning app, with lineage and audit",
      "vs Pigment: Cortex AI runs on the same data finance closes the books on",
    ],
  },

  sites: ["Austin, TX (HQ)", "Sunnyvale, CA", "Cork, Ireland", "Pune, India", "Tokyo, Japan"],
  commodities: [{ label: "Cloud Compute Rate", unit: "$/vCPU-hour" }, { label: "Telemetry Storage", unit: "$/TB-month" }],
  regulations: { primary: "SOX 404 & ASC 606", safety: "FedRAMP High, SOC 2 & GDPR" },
  specialistRole: "Director of FP&A Systems",

  currencyConfig: {
    functionalCurrency: "USD",
    reportingCurrencies: ["USD", "EUR", "GBP", "JPY"],
    defaultReportingCurrency: "USD",
    pivotCurrency: "USD",
    entityCurrencyMap: {
      "CrowdStrike, Inc. (US)": "USD",
      "CrowdStrike Ireland Ltd": "EUR",
      "CrowdStrike UK Ltd": "GBP",
      "CrowdStrike Japan G.K.": "JPY",
      "CrowdStrike Australia Pty": "AUD",
      "CrowdStrike India Pvt Ltd": "INR",
    },
    translationRules: {
      incomeStatement: "AVERAGE",
      balanceSheetMonetary: "CLOSING",
      balanceSheetNonMonetary: "HISTORICAL",
      equity: "HISTORICAL",
      cashFlow: "AVERAGE",
    },
    enableCTA: false,
    ctaEquityAccountId: "bs-oci",
    enableRevaluation: true,
    revalPnLAccountId: "nonop-oth",
    fxRateSource: "MANUAL",
    budgetRatePolicy: "FIXED_AT_CREATION",
  },

  securityConfig: {
    enableRLS: true,
    enableDimensionSecurity: true,
    enableDualApproval: true,
    defaultRole: "PLANNER",
    soxComplianceMode: true,
    segregationRules: [
      { role1: "PLANNER", role2: "APPROVER", rule: "CANNOT_COEXIST" },
    ],
    autoLockOnApproval: true,
    autoLockOnPeriodClose: true,
  },
};

// Read by db/export-seed-config.ts (not part of the IndustryConfig interface).
(CONFIG as IndustryConfig & { sourceSystem?: string }).sourceSystem = "ERP General Ledger";
