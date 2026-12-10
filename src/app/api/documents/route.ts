import { NextResponse } from "next/server";

const DOCUMENTS = [
  { doc_id: "d1", title: "Net new ARR pacing to $1.27B, ahead of plan", source: "brief", source_ref: "SDP ARR model — bookings and renewals from CRM (synthetic data)", excerpt: "Q3 FY27 ending ARR is $6.06B. Next-Gen SIEM and Cloud Security added $118M of net new ARR in the quarter; gross retention held at 97%.", dimensions: ["Endpoint & Core Platform", "CrowdStrike UK Ltd"], created_at: "2 days ago" },
  { doc_id: "d2", title: "Snowflake and Adaptive differ by $0.43M", source: "news", source_ref: "SDP Adaptive reconciliation — Snowflake plan vs Adaptive export (synthetic data)", excerpt: "The Q3 forecast P&L ties across all six entities except 3 accounts in Japan and India, where Adaptive still translates at last quarter's plan rate.", dimensions: [""], created_at: "3 days ago" },
  { doc_id: "d3", title: "Q3 forecast operating margin 24.6%, 20 bps above budget", source: "news", source_ref: "SDP Q3 Forecast (9+3) vs Budget", excerpt: "Revenue lands at $5.92B. Cloud and data platform cost per billion events fell 6%, offsetting the SIEM ingestion ramp; S&M stays at 31% of revenue.", dimensions: [""], created_at: "5 days ago" },
  { doc_id: "d4", title: "Entity cash forecast converges in 5 iterations", source: "erp_feed", source_ref: "SDP three-statement engine — interest on cash circularity (synthetic data)", excerpt: "Interest income on the $5.2B cash balance feeds net income, retained earnings and back into cash. The solver converges to under $1K in 5 passes; a full run takes about 40 seconds.", dimensions: ["", "CrowdStrike Ireland Ltd", "COGS"], created_at: "1 week ago" },
  { doc_id: "d5", title: "JPY moves the CTA $11.1M unfavourable", source: "email", source_ref: "SDP FX engine — closing vs historical rates by entity (synthetic data)", excerpt: "Yen weakness against the plan rate reduces translated Japan net assets. The budget comparison stays FX-neutral because the plan is held at rates fixed when the version was created.", dimensions: [""], created_at: "1 week ago" },
];

export async function GET() {
  return NextResponse.json({ documents: DOCUMENTS, total: DOCUMENTS.length });
}
