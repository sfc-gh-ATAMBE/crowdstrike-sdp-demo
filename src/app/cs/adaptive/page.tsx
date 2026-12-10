"use client";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { SegmentedToggle } from "@/components/segmented-toggle";
import { useDemoData, SourceChip, Card, DataTable, Pill, Insight, KpiGrid, TwoCol, num } from "@/components/demo/ui";
import { reconciliation, LOAD_LOG, MIGRATION_PLAN, type ReconRow } from "@/lib/crwd/model";

type Filter = "all" | "exceptions";
const TONE: Record<ReconRow["status"], "green" | "amber" | "red"> = { Tied: "green", Investigate: "amber", "Out of tolerance": "red" };

export default function AdaptivePage() {
  const { data: recon, source, table } = useDemoData<ReconRow[]>("recon", reconciliation());
  const { data: loads } = useDemoData<typeof LOAD_LOG>("loads", LOAD_LOG);
  const [filter, setFilter] = useState<Filter>("exceptions");

  const totalSf = recon.filter(r => r.account.endsWith("Revenue")).reduce((s, r) => s + r.snowflake, 0);
  const absVar = recon.reduce((s, r) => s + Math.abs(r.variance), 0);
  const out = recon.filter(r => r.status === "Out of tolerance");
  const outEntities = new Set(out.map(r => r.entity)).size;
  const tied = recon.filter(r => r.status === "Tied").length;
  const rows = recon.filter(r => filter === "all" || r.status !== "Tied");

  return (
    <>
      <PageHeader title="Adaptive Migration & Load" subtitle="Parallel run: Snowflake is the planning engine; results load into Workday Adaptive Planning until it is retired" badge="AI-Augmented" sticky right={<SourceChip source={source} table={table} />} />

      <KpiGrid>
        <KpiCard label="Q3 Forecast Revenue — Snowflake" value={`$${(totalSf / 1000).toFixed(2)}B`} delta={0} deltaLabel="system of record" status="neutral" sparkData={[5.8, 5.84, 5.87, 5.9, 5.91]} comparison="Six entities, USD at plan rates" />
        <KpiCard label="Absolute Variance vs Adaptive" value={`$${absVar.toFixed(2)}M`} delta={Number((absVar / totalSf * 100).toFixed(3))} deltaLabel="% of revenue" status="neutral" sparkData={[2.1, 1.4, 0.9, 0.6, absVar]} comparison="Tolerance $0.05M per account" />
        <KpiCard label="Accounts Tied" value={`${tied} of ${recon.length}`} delta={out.length} deltaLabel="out of tolerance" status={out.length ? "negative" : "positive"} sparkData={[28, 31, 33, tied]} comparison={`${outEntities} entities with exceptions`} />
        <KpiCard label="Last Load" value={loads[loads.length - 1]?.result || "—"} delta={loads.reduce((s, l) => s + l.rows, 0) / 1000} deltaLabel="K rows this cycle" status="positive" sparkData={loads.map(l => l.durationSec)} comparison={loads[loads.length - 1]?.started} />
      </KpiGrid>

      <Insight title="Adaptive reconciliation" recommendation="Reload the Japan plan using the Q3 plan rate, and add cost center 6140 to the Adaptive dimension from the shared cost-center table. Both exceptions then clear.">
        Snowflake and Adaptive differ by <b>${absVar.toFixed(2)}M</b> across {recon.length} entity-account pairs. Of the <b>{out.length} accounts out of tolerance</b>, two are in Japan, where Adaptive translated at last quarter&apos;s plan rate. The third is in India, where a cost center created in Snowflake on Oct 28 hasn&apos;t reached Adaptive yet. Loads use modeled sheets with formulas turned off on loaded accounts, so Adaptive can&apos;t recalculate a loaded number. Each load is confirmed against row counts and control totals by entity.
      </Insight>

      <Card title="Snowflake vs Adaptive — Q3 Forecast P&L ($M)" subtitle="By entity and account · click All to see tied accounts" pad={false}
        right={<SegmentedToggle size="sm" options={[{ value: "exceptions", label: "Exceptions" }, { value: "all", label: "All" }]} value={filter} onChange={setFilter} />}>
        <DataTable rows={rows} rowKey={(r, i) => `${r.entity}-${r.account}-${i}`} cols={[
          { key: "entity", label: "Entity", render: r => <b>{r.entity}</b> },
          { key: "account", label: "Account" },
          { key: "snowflake", label: "Snowflake", align: "right", render: r => r.snowflake.toFixed(2) },
          { key: "adaptive", label: "Adaptive", align: "right", render: r => r.adaptive.toFixed(2) },
          { key: "variance", label: "Variance", align: "right", render: r => <b style={{ color: r.variance ? "#B91C1C" : "#047857" }}>{r.variance.toFixed(2)}</b> },
          { key: "status", label: "Status", render: r => <Pill tone={TONE[r.status]}>{r.status}</Pill> },
          { key: "note", label: "Reason" },
        ]} />
      </Card>

      <TwoCol>
        <Card title="Load Log — Snowflake → Adaptive" subtitle="Import type, replace vs append, and the check that confirms each load" pad={false}>
          <DataTable rows={loads} cols={[
            { key: "run", label: "Run", render: r => <b>{r.run}</b> },
            { key: "target", label: "Target" },
            { key: "importType", label: "Import" },
            { key: "rows", label: "Rows", align: "right", render: r => num(r.rows) },
            { key: "durationSec", label: "Secs", align: "right" },
            { key: "result", label: "Result", render: r => <Pill tone={r.result === "Success" ? "green" : "amber"}>{r.result}</Pill> },
            { key: "check", label: "Confirmation" },
          ]} />
        </Card>
        <Card title="Migration Plan" subtitle="From parallel run to retiring Adaptive" pad={false}>
          <DataTable rows={MIGRATION_PLAN} cols={[
            { key: "phase", label: "Phase", render: r => <b>{r.phase}</b> },
            { key: "scope", label: "Scope" },
            { key: "status", label: "Status", render: r => <Pill tone={r.status === "Live" ? "green" : r.status === "In progress" ? "blue" : "grey"}>{r.status}</Pill> },
            { key: "exit", label: "Exit criterion" },
          ]} />
        </Card>
      </TwoCol>
    </>
  );
}
