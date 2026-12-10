"use client";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { useDemoData, SourceChip, Card, DataTable, Pill, Insight, KpiGrid, TwoCol } from "@/components/demo/ui";
import { VERSIONS, AUDIT_TRAIL, SOX_CONTROLS } from "@/lib/crwd/model";

type Version = (typeof VERSIONS)[number] & { status: string };

export default function ControlsPage() {
  const { data: versions0, source, table } = useDemoData<Version[]>("versions", VERSIONS as unknown as Version[]);
  const { data: audit } = useDemoData<typeof AUDIT_TRAIL>("audit", AUDIT_TRAIL);
  const { data: controls } = useDemoData<typeof SOX_CONTROLS>("controls", SOX_CONTROLS);
  const [role, setRole] = useState<"Planner" | "Corporate FP&A">("Planner");
  const [locks, setLocks] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const versions = versions0.map(v => ({ ...v, status: locks[v.id] ?? v.status }));

  const effective = controls.filter(c => c.result === "Effective").length;
  const tryLock = (v: Version) => {
    if (role !== "Corporate FP&A") { setMsg(`Denied: the ${role} role cannot lock or unlock versions. The row access policy only allows Controller and Corporate FP&A.`); return; }
    const next = v.status === "Locked" ? "Open for Q4" : "Locked";
    setLocks(o => ({ ...o, [v.id]: next }));
    setMsg(`${v.name} set to "${next}" by Corporate FP&A. Written to the audit trail with a timestamp.`);
  };

  return (
    <>
      <PageHeader title="Versions, Locks & SOX Controls" subtitle="Version registry, lock enforcement, cell-level audit trail and the control evidence Internal Audit reviews" badge="AI-Augmented" sticky right={<SourceChip source={source} table={table} />} />

      <KpiGrid>
        <KpiCard label="Plan Versions" value={String(versions.length)} delta={versions.filter(v => v.status === "Locked").length} deltaLabel="locked" status="neutral" sparkData={[2, 3, 3, 4]} comparison="Actuals, Budget, Q3 Forecast, FY28 draft" />
        <KpiCard label="Edits Logged (last 7 days)" value={String(audit.length)} delta={audit.filter(a => a.method.startsWith("AI")).length} deltaLabel="AI-suggested, approved" status="neutral" sparkData={[3, 4, 2, 5, audit.length]} comparison="Before/after, user, method, reason" />
        <KpiCard label="SOX Controls Effective" value={`${effective} of ${controls.length}`} delta={controls.length - effective} deltaLabel="exceptions" status={effective === controls.length ? "positive" : "negative"} sparkData={[4, 5, 5, effective]} comparison="Last tested at Q3 close" />
        <KpiCard label="Actuals Lock" value="Through Oct 2026" delta={0} deltaLabel="locked at close" status="positive" sparkData={[7, 8, 9, 10]} comparison="Locked by the period-close job" />
      </KpiGrid>

      <Insight title="Controls" recommendation="Clear FPA-05 by fixing the two Adaptive exceptions. Every other control has current evidence in Snowflake.">
        Versions are rows in a version table, and locks are enforced by a <b>row access policy</b>, not by the application. A planner can&apos;t write to a locked version even through SQL. Every edit, including approved AI suggestions, is written to an audit table with before and after values, user, method and reason. Snowflake&apos;s access history independently records every query. SQL and formula changes go through pull requests. Try locking a version below as a Planner, then as Corporate FP&A.
      </Insight>

      <Card title="Version Registry" subtitle="Click Lock / Unlock to test the enforcement"
        right={<select value={role} onChange={e => { setRole(e.target.value as any); setMsg(null); }} style={{ fontSize: 12, padding: "5px 8px", borderRadius: 6, border: "1px solid var(--bg-card-border)", background: "var(--bg-card)", color: "var(--text-primary)" }}><option>Planner</option><option>Corporate FP&A</option></select>} pad={false}>
        <DataTable rows={versions} rowKey={r => String(r.id)} cols={[
          { key: "name", label: "Version", render: r => <b>{r.name}</b> },
          { key: "type", label: "Type" },
          { key: "fxPolicy", label: "FX Policy" },
          { key: "lockedThrough", label: "Locked Through" },
          { key: "lockedBy", label: "Locked By" },
          { key: "lockedAt", label: "Locked At" },
          { key: "status", label: "Status", render: r => <Pill tone={r.status === "Locked" ? "red" : r.status === "Draft" ? "grey" : "green"}>{r.status}</Pill> },
          { key: "action", label: "", render: r => r.type === "ACTUALS" ? <span style={{ fontSize: 11, color: "var(--text-muted)" }}>System</span> : <button className="btn-ghost" style={{ padding: "3px 10px", fontSize: 11 }} onClick={() => tryLock(r)}>{r.status === "Locked" ? "Unlock" : "Lock"}</button> },
        ]} />
        {msg && <div style={{ padding: "10px 18px", fontSize: 12, color: msg.startsWith("Denied") ? "#B91C1C" : "#047857", borderTop: "1px solid var(--bg-card-border)" }}>{msg}</div>}
      </Card>

      <TwoCol>
        <Card title="Plan Edit Audit Trail" subtitle="FACT_PLAN_ENTRY_HISTORY" pad={false}>
          <DataTable rows={audit} cols={[
            { key: "ts", label: "When" },
            { key: "user", label: "User" },
            { key: "entity", label: "Entity / Account", render: r => <>{r.entity}<div style={{ fontSize: 10, color: "var(--text-muted)" }}>{r.account} · {r.period}</div></> },
            { key: "change", label: "Before → After", align: "right", render: r => r.method === "Lock" ? "—" : `${r.before.toLocaleString()} → ${r.after.toLocaleString()}` },
            { key: "method", label: "Method", render: r => <Pill tone={r.method.startsWith("AI") ? "purple" : r.method === "Lock" ? "red" : "grey"}>{r.method}</Pill> },
            { key: "reason", label: "Reason" },
          ]} />
        </Card>
        <Card title="SOX Control Matrix — Planning" subtitle="Evidence produced from Snowflake" pad={false}>
          <DataTable rows={controls} cols={[
            { key: "id", label: "ID", render: r => <b>{r.id}</b> },
            { key: "control", label: "Control" },
            { key: "type", label: "Type" },
            { key: "evidence", label: "Evidence" },
            { key: "result", label: "Result", render: r => <Pill tone={r.result === "Effective" ? "green" : "amber"}>{r.result}</Pill> },
          ]} />
        </Card>
      </TwoCol>
    </>
  );
}
