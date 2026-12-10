"use client";
import { useState } from "react";
import { ChevronDown, X } from "lucide-react";

interface Document {
  doc_id: string;
  title: string;
  source: string;
  source_ref: string;
  excerpt: string;
  dimensions: string[];
  created_at: string;
}

const SOURCE_COLORS: Record<string, string> = {
  email: "#29B5E8",
  news: "#11567F",
  erp_feed: "#003545",
  upload: "#0891b2",
  brief: "#64748b",
};

// CUSTOMIZE: Replace with customer-specific intelligence signals during Phase 4C.
// Data is inline (not fetched) because SPCS ingress auth intercepts client-side API calls.
const DOCUMENTS: Document[] = [
  { doc_id: "d1", title: "Net new ARR pacing to $1.27B, ahead of plan", source: "brief", source_ref: "SDP ARR model — bookings and renewals from CRM (synthetic data)", excerpt: "Q3 FY27 ending ARR is $6.06B. Next-Gen SIEM and Cloud Security added $118M of net new ARR in the quarter; gross retention held at 97%.", dimensions: ["Endpoint & Core Platform", "CrowdStrike UK Ltd"], created_at: "2 days ago" },
  { doc_id: "d2", title: "Snowflake and Adaptive differ by $0.43M", source: "news", source_ref: "SDP Adaptive reconciliation — Snowflake plan vs Adaptive export (synthetic data)", excerpt: "The Q3 forecast P&L ties across all six entities except 3 accounts in Japan and India, where Adaptive still translates at last quarter's plan rate.", dimensions: [""], created_at: "3 days ago" },
  { doc_id: "d3", title: "Q3 forecast operating margin 24.6%, 20 bps above budget", source: "news", source_ref: "SDP Q3 Forecast (9+3) vs Budget", excerpt: "Revenue lands at $5.92B. Cloud and data platform cost per billion events fell 6%, offsetting the SIEM ingestion ramp; S&M stays at 31% of revenue.", dimensions: [""], created_at: "5 days ago" },
  { doc_id: "d4", title: "Entity cash forecast converges in 5 iterations", source: "erp_feed", source_ref: "SDP three-statement engine — interest on cash circularity (synthetic data)", excerpt: "Interest income on the $5.2B cash balance feeds net income, retained earnings and back into cash. The solver converges to under $1K in 5 passes; a full run takes about 40 seconds.", dimensions: ["", "CrowdStrike Ireland Ltd", "COGS"], created_at: "1 week ago" },
  { doc_id: "d5", title: "JPY moves the CTA $11.1M unfavourable", source: "email", source_ref: "SDP FX engine — closing vs historical rates by entity (synthetic data)", excerpt: "Yen weakness against the plan rate reduces translated Japan net assets. The budget comparison stays FX-neutral because the plan is held at rates fixed when the version was created.", dimensions: [""], created_at: "1 week ago" },
];

export function IntelligenceSignalsCard() {
  const [expanded, setExpanded] = useState(false);
  const documents = DOCUMENTS;
  const latest3 = documents.slice(0, 3);

  return (
    <>
      <div className="card expandable-card" style={{ padding: "1rem 1.25rem", cursor: "pointer" }} onClick={() => setExpanded(true)}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h4 style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)", textTransform: "uppercase" }}>Intelligence Signals</h4>
          <ChevronDown size={14} style={{ color: "var(--text-muted)" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {latest3.map(doc => (
            <div key={doc.doc_id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 9, padding: "1px 6px", borderRadius: 4, background: SOURCE_COLORS[doc.source] || "#64748b", color: "#fff" }}>{doc.source}</span>
              <span style={{ fontSize: 12, color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{doc.title}</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
          <span style={{ fontSize: 10, color: "var(--text-muted)" }}>{documents.length} documents ingested via Cortex Search</span>
          <span style={{ fontSize: 9, padding: "3px 8px", borderRadius: 4, background: "rgba(41,181,232,0.08)", color: "var(--accent)", fontWeight: 600 }}>Cortex Search + AI_PARSE_DOCUMENT</span>
        </div>
      </div>

      {expanded && (
        <>
          <div onClick={() => setExpanded(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 60 }} />
          <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: 720, maxHeight: "80vh", background: "var(--bg-secondary)", border: "1px solid var(--bg-card-border)", borderRadius: 12, zIndex: 65, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem 1.5rem", borderBottom: "1px solid var(--bg-card-border)" }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)" }}>Intelligence Signals — Document Corpus</h3>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>Unstructured data ingested and indexed for RAG-powered planning intelligence</p>
              </div>
              <button onClick={() => setExpanded(false)} style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer" }}><X size={18} /></button>
            </div>
            <div style={{ padding: "0.75rem 1.5rem", borderBottom: "1px solid var(--bg-card-border)", background: "rgba(41,181,232,0.04)" }}>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <span style={{ fontSize: 10, padding: "3px 8px", borderRadius: 4, background: "rgba(41,181,232,0.12)", color: "var(--accent)", fontWeight: 600 }}>Cortex Search Service</span>
                <span style={{ fontSize: 10, padding: "3px 8px", borderRadius: 4, background: "rgba(41,181,232,0.12)", color: "var(--accent)", fontWeight: 600 }}>AI_PARSE_DOCUMENT (PDF/email extraction)</span>
                <span style={{ fontSize: 10, padding: "3px 8px", borderRadius: 4, background: "rgba(41,181,232,0.12)", color: "var(--accent)", fontWeight: 600 }}>Snowflake Managed Iceberg (document storage)</span>
              </div>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "1rem 1.5rem" }}>
              {documents.map(doc => (
                <div key={doc.doc_id} style={{ padding: "12px 14px", background: "var(--bg-card)", border: "1px solid var(--bg-card-border)", borderRadius: 8, marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: 9, padding: "2px 6px", borderRadius: 4, background: SOURCE_COLORS[doc.source] || "#64748b", color: "#fff", fontWeight: 600 }}>{doc.source}</span>
                    <span style={{ fontSize: 10, color: "var(--text-muted)" }}>{doc.source_ref}</span>
                    <span style={{ fontSize: 10, color: "var(--text-muted)", marginLeft: "auto" }}>{doc.created_at}</span>
                  </div>
                  <h4 style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", marginBottom: 4 }}>{doc.title}</h4>
                  <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.4 }}>{doc.excerpt}</p>
                  {doc.dimensions.length > 0 && (
                    <div style={{ display: "flex", gap: 4, marginTop: 6, flexWrap: "wrap" }}>
                      {doc.dimensions.map(dim => (
                        <span key={dim} style={{ fontSize: 9, padding: "1px 6px", borderRadius: 4, background: "var(--bg-hover)", color: "var(--text-muted)" }}>{dim}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
