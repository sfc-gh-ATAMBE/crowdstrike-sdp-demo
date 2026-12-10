import { NextResponse } from "next/server";

const DOCUMENTS = [
  { doc_id: "d1", title: "Net new ARR pacing to $1.27B, ahead of plan", source: "brief", source_ref: "SDP ARR model — bookings and renewals from CRM (synthetic data)", excerpt: "Q3 FY27 ending ARR is $6.06B. Next-Gen SIEM and Cloud Security added $118M of net new ARR in the quarter; gross retention held at 97%.", dimensions: ["Endpoint & Core Platform", "CrowdStrike UK Ltd"], created_at: "2 days ago" },
  { doc_id: "d2", title: "Adaptive load ties to Workday after month-end", source: "news", source_ref: "SDP Adaptive load check — Workday vs Adaptive comparison report (synthetic data)", excerpt: "Actuals load into bottom-level input intersections (GL account > cost center > month); formulas stay on. After accounting finalises postings, the comparison report flags 3 cost centers out of tolerance.", dimensions: [""], created_at: "3 days ago" },
  { doc_id: "d3", title: "Q3 forecast operating margin 24.6%, 20 bps above budget", source: "news", source_ref: "SDP Q3 Forecast (9+3) vs Budget", excerpt: "Revenue lands at $5.92B. Cloud and data platform cost per billion events fell 6%, offsetting the SIEM ingestion ramp; S&M stays at 31% of revenue.", dimensions: [""], created_at: "5 days ago" },
  { doc_id: "d4", title: "LRP re-run finishes in under 5 minutes", source: "erp_feed", source_ref: "SDP LRP engine — one-way 9-level calculation chain (synthetic data)", excerpt: "Headcount → cost per head and expense → allocations → P&L by entity, then the consolidated annual balance sheet and FCF in one pass. Interest is an input from Google Sheets by fiscal year and entity, so nothing loops back.", dimensions: ["", "CrowdStrike Ireland Ltd", "COGS"], created_at: "1 week ago" },
  { doc_id: "d5", title: "GBP +5% toggle adds $6.25M to UK opex", source: "email", source_ref: "SDP LRP FX — Bloomberg forward curves by forecast version (synthetic data)", excerpt: "£100M of UK entity opex at the 1.25 forward rate is $125.0M; at 1.3125 it is $131.25M. The forward curve is versioned with each forecast, so prior versions keep their rates for comparison.", dimensions: [""], created_at: "1 week ago" },
];

export async function GET() {
  return NextResponse.json({ documents: DOCUMENTS, total: DOCUMENTS.length });
}
