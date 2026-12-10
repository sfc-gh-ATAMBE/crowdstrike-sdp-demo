"use client";
import { useMemo, useState, useCallback } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { ChartCard, SeriesConfig, ChartType } from "@/components/chart-picker";
import { MultiChart } from "@/components/multi-chart";
import { SegmentedToggle } from "@/components/segmented-toggle";
import { AgentPanel, type AgentProposal } from "@/components/agent-panel";
import { useDemoData, SourceChip, Card, DataTable, Pill, Insight, KpiGrid, TwoCol, pct } from "@/components/demo/ui";
import { arrWaterfall, revenueByQuarter, CATEGORIES, QUARTERS, PLAN_NNARR_FY27, CURRENT_LABEL, type ArrRow, type Category } from "@/lib/crwd/model";
import { logEdit } from "@/lib/log-edit";

const m = (v: number, d = 0) => `$${v.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })}M`;
const b = (v: number) => `$${(v / 1000).toFixed(2)}B`;

export default function ArrPage() {
  const { data: rows, source, table } = useDemoData<ArrRow[]>("arr", arrWaterfall());
  const [cat, setCat] = useState<"all" | Category>("all");
  const [decisions, setDecisions] = useState<Record<string, "accepted" | "rejected">>({});
  const rev = revenueByQuarter();

  const sel = rows.filter(r => cat === "all" || r.category === cat);
  const byQ = QUARTERS.map(q => {
    const rs = sel.filter(r => r.quarter === q);
    const s = (k: keyof ArrRow) => rs.reduce((a, r) => a + (r[k] as number), 0);
    return { quarter: q, closed: rs[0]?.closed ?? false, opening: s("opening"), newLogo: s("newLogo"), expansion: s("expansion"), contraction: s("contraction"), churn: s("churn"), netNew: s("netNew"), ending: s("ending"), flex: s("flexEnding") };
  });
  const q3 = byQ[6], q4 = byQ[7], fy26end = byQ[3];
  const fy27nn = byQ.slice(4).reduce((a, q) => a + q.netNew, 0);
  const grr = 100 - (-(q3.contraction + q3.churn) * 4 / q3.opening) * 100;
  const nrr = 100 + ((q3.expansion + q3.contraction + q3.churn) * 4 / q3.opening) * 100;

  const chart = useMemo(() => byQ.map(q => ({ name: q.quarter + (q.closed ? "" : " (F)"), "New Logo": Math.round(q.newLogo), Expansion: Math.round(q.expansion), "Contraction & Churn": Math.round(q.contraction + q.churn), "Net New ARR": Math.round(q.netNew) })), [rows, cat]);
  const catRows = CATEGORIES.map(c => {
    const r3 = rows.find(r => r.category === c && r.quarter === "Q3 FY27")!, r0 = rows.find(r => r.category === c && r.quarter === "Q3 FY26")!;
    const fy = rows.filter(r => r.category === c && r.quarter.endsWith("FY27")).reduce((a, r) => a + r.netNew, 0);
    return { category: c, ending: r3.ending, yoy: (r3.ending / r0.ending - 1) * 100, flex: r3.flexEnding, flexPct: r3.flexEnding / r3.ending * 100, fyNetNew: fy };
  });

  const proposals: AgentProposal[] = [
    { id: "a1", level: "cluster", dimensions: { Category: "Next-Gen SIEM & Data", Quarter: "Q4 FY27" }, metric: "Net new ARR ($M)", current_value: 102, proposed_value: 111, confidence: 0.84, rationale: "Legacy SIEM end-of-life notices are pulling 6 displacement deals into January. Weighted pipeline supports $9M more Q4 net new ARR.", status: decisions.a1 || "pending" },
    { id: "a2", level: "cluster", dimensions: { Category: "Endpoint & Core Platform", Quarter: "Q4 FY27" }, metric: "Contraction ($M)", current_value: -14, proposed_value: -18, confidence: 0.77, rationale: "Five Flex conversions consolidate module SKUs with a 6–9% price step-down at renewal. Raise expected Q4 contraction.", status: decisions.a2 || "pending" },
    { id: "a3", level: "leaf", dimensions: { Metric: "Falcon Flex ARR", Quarter: "Q4 FY27" }, metric: "Ending Flex ARR ($M)", current_value: Math.round(q4.flex), proposed_value: Math.round(q4.flex * 1.03), confidence: 0.8, rationale: "Flex re-ups are averaging 1.9x the original commitment; 14 re-ups are scheduled for Q4.", status: decisions.a3 || "pending" },
  ];
  const decide = useCallback((id: string, d: "accepted" | "rejected") => {
    const p = proposals.find(x => x.id === id);
    setDecisions(o => ({ ...o, [id]: d }));
    if (p && d === "accepted") logEdit({ module: "/cs/arr", accountCode: "stat-arr", period: "2027-01", versionId: 3, previousValue: p.current_value, newValue: p.proposed_value, source: "AI_SUGGESTION", metadata: { proposal: id, ...p.dimensions } });
  }, [proposals]);

  return (
    <>
      <PageHeader title="ARR & Subscription Revenue" subtitle={`ARR waterfall by category · subscription revenue recognised ratably from ARR · ${CURRENT_LABEL}`} badge="AI-Augmented" sticky
        right={<div style={{ display: "flex", gap: 10, alignItems: "center" }}><select value={cat} onChange={e => setCat(e.target.value as any)} style={{ fontSize: 12, padding: "5px 8px", borderRadius: 6, border: "1px solid var(--bg-card-border)", background: "var(--bg-card)", color: "var(--text-primary)" }}><option value="all">All categories</option>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select><SourceChip source={source} table={table} /></div>} />

      <KpiGrid>
        <KpiCard label="Ending ARR (Q3 FY27)" value={b(q3.ending)} delta={Number(((q3.ending / byQ[2].ending - 1) * 100).toFixed(1))} deltaLabel="YoY" status="positive" sparkData={byQ.slice(0, 7).map(q => q.ending)} comparison={`FY26 year-end ${b(fy26end.ending)}`} />
        <KpiCard label="Net New ARR — FY27 (Q3F)" value={m(fy27nn)} delta={Number(((fy27nn / (cat === "all" ? PLAN_NNARR_FY27 : fy27nn) - 1) * 100).toFixed(1))} deltaLabel={cat === "all" ? "vs plan" : "category"} status="positive" sparkData={byQ.map(q => q.netNew)} comparison={`Q4 forecast ${m(q4.netNew)}`} />
        <KpiCard label="Falcon Flex ARR" value={b(q3.flex)} delta={Number((q3.flex / q3.ending * 100).toFixed(0))} deltaLabel="% of ARR" status="positive" sparkData={byQ.slice(0, 7).map(q => q.flex)} comparison={`FY26 year-end ${b(fy26end.flex)}`} />
        <KpiCard label="Gross / Net Retention" value={`${pct(grr, 1)} / ${pct(nrr, 0)}`} delta={0} deltaLabel="annualised Q3" status="neutral" sparkData={[97, 97, 97.1, 97, 97, 97, 97]} comparison="Expansion, contraction & churn on opening ARR" />
      </KpiGrid>

      <Insight title="ARR" recommendation="Accept the SIEM and Flex adjustments; hold the endpoint contraction view until the five Flex conversions close.">
        Ending ARR reached <b>{b(q3.ending)}</b> at the Q3 close, and FY27 net new ARR is pacing to <b>{m(fy27nn)}</b> against a {m(PLAN_NNARR_FY27)} plan. Next-Gen SIEM and Cloud Security are about 43% of new ARR this year. Falcon Flex is <b>{pct(q3.flex / q3.ending * 100, 0)}</b> of ARR. Because subscription revenue is recognised from the same ARR table, the revenue forecast moves with every ARR change. There is no separate revenue model to reconcile.
      </Insight>

      <ChartCard title="ARR Waterfall by Quarter ($M)" subtitle="New logo + expansion − contraction & churn = net new ARR · (F) = forecast" chartId="cs-arr-waterfall" defaultType="bar" height={260} seriesNames={["New Logo", "Expansion", "Contraction & Churn", "Net New ARR"]}>
        {(series: SeriesConfig[], showLabels: boolean, h: number, globalType: ChartType, labelCfg: any) => (
          <MultiChart data={chart} series={series} globalType={globalType} height={h} xKey="name" labelConfig={labelCfg} yTickFormatter={(v: number) => `$${v}M`} tooltipFormatter={(v: number) => m(v)} />
        )}
      </ChartCard>

      <TwoCol ratio="3fr 2fr">
        <Card title="ARR by Category (Q3 FY27)" subtitle="Ending ARR, growth, Falcon Flex share and FY27 net new ARR" pad={false}>
          <DataTable rows={catRows} cols={[
            { key: "category", label: "Category", render: r => <b>{r.category}</b> },
            { key: "ending", label: "Ending ARR", align: "right", render: r => m(r.ending) },
            { key: "yoy", label: "YoY", align: "right", render: r => <span style={{ color: "#047857", fontWeight: 600 }}>+{pct(r.yoy)}</span> },
            { key: "flex", label: "Flex ARR", align: "right", render: r => m(r.flex) },
            { key: "flexPct", label: "Flex %", align: "right", render: r => pct(r.flexPct, 0) },
            { key: "fyNetNew", label: "FY27 NNARR", align: "right", render: r => m(r.fyNetNew) },
          ]} />
        </Card>
        <Card title="Revenue from ARR ($M)" subtitle="Subscription = average ARR ÷ 4 × recognition factor; services separate" pad={false}>
          <DataTable rows={rev} cols={[
            { key: "quarter", label: "Quarter", render: r => <>{r.quarter} {!r.closed && <Pill tone="blue">Forecast</Pill>}</> },
            { key: "subscription", label: "Subscription", align: "right", render: r => m(r.subscription, 1) },
            { key: "services", label: "Services", align: "right", render: r => m(r.services, 1) },
            { key: "total", label: "Total", align: "right", render: r => <b>{m(r.total, 1)}</b> },
          ]} />
        </Card>
      </TwoCol>

      <Card title="Waterfall Detail ($M)" subtitle={cat === "all" ? "All categories" : cat} pad={false}>
        <DataTable rows={byQ} cols={[
          { key: "quarter", label: "Quarter", render: r => <b>{r.quarter}</b> },
          { key: "opening", label: "Opening", align: "right", render: r => m(r.opening, 1) },
          { key: "newLogo", label: "New Logo", align: "right", render: r => m(r.newLogo, 1) },
          { key: "expansion", label: "Expansion", align: "right", render: r => m(r.expansion, 1) },
          { key: "contraction", label: "Contraction", align: "right", render: r => <span style={{ color: "#B91C1C" }}>{m(r.contraction, 1)}</span> },
          { key: "churn", label: "Churn", align: "right", render: r => <span style={{ color: "#B91C1C" }}>{m(r.churn, 1)}</span> },
          { key: "netNew", label: "Net New", align: "right", render: r => <b>{m(r.netNew, 1)}</b> },
          { key: "ending", label: "Ending", align: "right", render: r => m(r.ending, 1) },
          { key: "closed", label: "", render: r => <Pill tone={r.closed ? "green" : "blue"}>{r.closed ? "Actual" : "Forecast"}</Pill> },
        ]} />
      </Card>

      <AgentPanel proposals={proposals} onAccept={id => decide(id, "accepted")} onReject={id => decide(id, "rejected")} agentName="ARR & Revenue Agent" phaseName="Q3 Forecast" />
    </>
  );
}
