"use client";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { SegmentedToggle } from "@/components/segmented-toggle";
import { useDemoData, SourceChip, Card, DataTable, Pill, Insight, KpiGrid, TwoCol, num } from "@/components/demo/ui";
import { costCenters, HIRING_PLAN, type CostCenterRow } from "@/lib/crwd/model";

const FUNCS = ["all", "Sales & Marketing", "Research & Development", "Cost of Revenue", "General & Administrative"] as const;

export default function HeadcountPage() {
  const { data: ccs, source, table } = useDemoData<CostCenterRow[]>("costcenters", costCenters());
  const [fn, setFn] = useState<(typeof FUNCS)[number]>("all");
  const [synced, setSynced] = useState(false);

  const rows = ccs.map(c => ({ ...c, inAdaptive: c.inAdaptive || synced })).filter(c => fn === "all" || c.function === fn);
  const actual = ccs.reduce((s, c) => s + c.actualHc, 0), plan = ccs.reduce((s, c) => s + c.planHc, 0);
  const cost = ccs.reduce((s, c) => s + c.loadedCostUsd, 0);
  const missing = ccs.filter(c => !c.inAdaptive && !synced);
  const byFn = FUNCS.slice(1).map(f => { const r = ccs.filter(c => c.function === f); return { function: f, actual: r.reduce((s, c) => s + c.actualHc, 0), plan: r.reduce((s, c) => s + c.planHc, 0), cost: r.reduce((s, c) => s + c.loadedCostUsd, 0) }; });

  return (
    <>
      <PageHeader title="Headcount & Cost Centers" subtitle="Hiring plan by shared cost center and entity · local-currency cost at plan rates · one dimension table for every planning app" badge="AI-Augmented" sticky right={<SourceChip source={source} table={table} />} />

      <KpiGrid>
        <KpiCard label="Headcount — Q3 Close (sample CCs)" value={num(actual)} delta={Number(((plan / actual - 1) * 100).toFixed(1))} deltaLabel="to January plan" status="neutral" sparkData={[9_800, 10_000, 10_150, actual]} comparison={`Plan ${num(plan)} in ${ccs.length} cost centers`} />
        <KpiCard label="Open Requisitions" value={num(plan - actual)} delta={HIRING_PLAN.reduce((s, h) => s + h.hires, 0)} deltaLabel="hires Nov–Jan" status="neutral" sparkData={HIRING_PLAN.map(h => h.hires)} comparison="Approved requisitions from Workday" />
        <KpiCard label="Annual Loaded Cost (plan)" value={`$${(cost / 1e9).toFixed(2)}B`} delta={0} deltaLabel="USD at Q3 plan rates" status="neutral" sparkData={[1.7, 1.8, 1.9, cost / 1e9]} comparison="Priced in local currency" />
        <KpiCard label="Cost Centers Out of Sync" value={String(missing.length)} delta={0} deltaLabel="vs Adaptive" status={missing.length ? "negative" : "positive"} sparkData={[0, 0, 1, missing.length]} comparison={missing.length ? missing.map(c => c.code).join(", ") : "All apps aligned"} />
      </KpiGrid>

      <Insight title="Shared dimensions" recommendation={missing.length ? "Push the shared cost-center table to Adaptive now (button below), so cost center 6140 can take its first hires in January." : "All planning apps read the same cost-center table."}>
        Entity and cost center are <b>shared dimension tables</b> in Snowflake. Headcount, opex, BvA and the Adaptive load all reference them, so a new cost center is created once. Cost center <b>6140 (SIEM Engineering, Pune)</b> was created on Oct 28 and is already in the Snowflake plan with 60 approved requisitions. Adaptive hasn&apos;t picked it up yet, which is the India exception on the Adaptive Migration page. The hiring plan is priced in local currency and translated at the version&apos;s plan rate.
      </Insight>

      <TwoCol ratio="2fr 3fr">
        <Card title="Headcount by Function" subtitle="Q3 actual vs January plan" pad={false}>
          <DataTable rows={byFn} cols={[
            { key: "function", label: "Function", render: r => <b>{r.function}</b> },
            { key: "actual", label: "Actual", align: "right", render: r => num(r.actual) },
            { key: "plan", label: "Plan", align: "right", render: r => num(r.plan) },
            { key: "cost", label: "Loaded Cost", align: "right", render: r => `$${(r.cost / 1e6).toFixed(0)}M` },
          ]} />
        </Card>
        <Card title="Hiring Plan — Q4 FY27" subtitle="Company-wide" pad={false}>
          <DataTable rows={HIRING_PLAN} cols={[
            { key: "month", label: "Month", render: r => <b>{r.month}</b> },
            { key: "hires", label: "Hires", align: "right", render: r => `+${num(r.hires)}` },
            { key: "attrition", label: "Attrition", align: "right", render: r => <span style={{ color: "#B91C1C" }}>{num(r.attrition)}</span> },
            { key: "ending", label: "Ending HC", align: "right", render: r => <b>{num(r.ending)}</b> },
          ]} />
        </Card>
      </TwoCol>

      <Card title="Shared Cost-Center Dimension" subtitle="DIM_SHARED_COST_CENTER · referenced by every planning app" pad={false}
        right={<div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <SegmentedToggle size="sm" options={FUNCS.map(f => ({ value: f, label: f === "all" ? "All" : f.split(" ")[0] }))} value={fn} onChange={setFn} />
          <button className="btn-primary" style={{ padding: "5px 12px", fontSize: 12 }} disabled={synced} onClick={() => setSynced(true)}>{synced ? "Synced to Adaptive" : "Push to Adaptive"}</button>
        </div>}>
        <DataTable rows={rows} rowKey={r => r.code} cols={[
          { key: "code", label: "CC", render: r => <b>{r.code}</b> },
          { key: "name", label: "Name" },
          { key: "entity", label: "Entity" },
          { key: "ccy", label: "Ccy" },
          { key: "actualHc", label: "Actual", align: "right", render: r => num(r.actualHc) },
          { key: "planHc", label: "Plan", align: "right", render: r => num(r.planHc) },
          { key: "openReqs", label: "Open Reqs", align: "right", render: r => num(r.openReqs) },
          { key: "loadedCostLocal", label: "Cost (local)", align: "right", render: r => `${(r.loadedCostLocal / 1e6).toLocaleString(undefined, { maximumFractionDigits: 1 })}M` },
          { key: "loadedCostUsd", label: "Cost (USD)", align: "right", render: r => `$${(r.loadedCostUsd / 1e6).toFixed(1)}M` },
          { key: "inAdaptive", label: "Adaptive", render: r => <Pill tone={r.inAdaptive ? "green" : "red"}>{r.inAdaptive ? "In sync" : "Missing"}</Pill> },
        ]} />
      </Card>
    </>
  );
}
