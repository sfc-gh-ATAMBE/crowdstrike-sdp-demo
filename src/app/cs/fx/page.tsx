"use client";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { SegmentedToggle } from "@/components/segmented-toggle";
import { useDemoData, SourceChip, Card, DataTable, Insight, KpiGrid, TwoCol } from "@/components/demo/ui";
import { fxTranslation, FX_RATES, TRANSLATION_RULES, type FxEntity } from "@/lib/crwd/model";

const m = (v: number, d = 1) => `$${v.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })}M`;
type RateKey = "budget" | "q3Plan" | "avgYtd" | "closing" | "historical";
const RATE_LABEL: Record<RateKey, string> = { budget: "Budget", q3Plan: "Q3 Plan", avgYtd: "Avg YTD", closing: "Closing", historical: "Historical" };

export default function FxPage() {
  const { data: fx, source, table } = useDemoData<FxEntity[]>("fx", fxTranslation());
  const { data: rates } = useDemoData<typeof FX_RATES>("fxrates", FX_RATES);
  const [view, setView] = useState<"budget" | "q3Plan">("budget");

  const impact = fx.reduce((s, e) => s + e.fxImpact, 0);
  const cta = fx.reduce((s, e) => s + e.cta, 0);
  const jp = fx.find(e => e.ccy === "JPY");
  // Re-translate non-USD revenue at the selected plan version's rates
  const atView = fx.map(e => { const r = rates.find(x => x.ccy === e.ccy)!; return { ...e, atSelected: e.localRevenue / r[view] }; });
  const selTotal = atView.reduce((s, e) => s + e.atSelected, 0), avgTotal = fx.reduce((s, e) => s + e.usdAtAverage, 0);

  return (
    <>
      <PageHeader title="FX Translation & CTA" subtitle="Plan rates by version · average for P&L, closing for monetary items, historical for equity · CTA in AOCI" sticky right={<SourceChip source={source} table={table} />} />

      <KpiGrid>
        <KpiCard label="Non-USD Revenue at Avg Rates" value={m(avgTotal, 0)} delta={Number((impact / avgTotal * 100).toFixed(2))} deltaLabel="% FX vs budget" status={impact < 0 ? "negative" : "positive"} sparkData={fx.map(e => e.usdAtAverage)} comparison="Five functional currencies" />
        <KpiCard label="FX Impact vs Budget Rates" value={m(impact)} delta={0} deltaLabel="budget comparison FX-neutral" status={impact < 0 ? "negative" : "positive"} sparkData={fx.map(e => e.fxImpact)} comparison="Revenue, avg YTD vs budget rate" />
        <KpiCard label="CTA — Q3 FY27" value={m(cta)} delta={Number((cta / 5230 * 100).toFixed(2))} deltaLabel="% of cash" status={cta < 0 ? "negative" : "positive"} sparkData={fx.map(e => e.cta)} comparison="Closing vs historical on net assets" />
        <KpiCard label="JPY Translation Adjustment" value={m(jp?.cta ?? 0)} delta={Number((((rates.find(r => r.ccy === "JPY")?.closing ?? 1) / (rates.find(r => r.ccy === "JPY")?.budget ?? 1) - 1) * 100).toFixed(1))} deltaLabel="% yen vs budget" status="negative" sparkData={[-2, -4, -7, jp?.cta ?? 0]} comparison="Largest single CTA driver" />
      </KpiGrid>

      <Insight title="FX" recommendation="Keep plan rates per version (set by Corporate FP&A when the version is created); report FX impact as a separate bridge line so the operating variance stays clean.">
        Each plan version stores its own rate table. The budget uses rates fixed when it was created, and the Q3 Forecast uses Q3 plan rates, so a version comparison isn&apos;t distorted by FX. Actuals translate the P&L at average rates and the balance sheet at closing. Equity stays at historical rates, so the difference lands in <b>CTA</b>: <b>{m(cta)}</b> this quarter, with the yen the largest driver at {m(jp?.cta ?? 0)}. During the transition, Adaptive is loaded in USD at these same rates so the two systems can&apos;t translate differently.
      </Insight>

      <TwoCol>
        <Card title="Rates by Version (local currency per USD)" subtitle="Plan rates are set per version; actuals use average and closing" pad={false}>
          <DataTable rows={rates} cols={[
            { key: "ccy", label: "Currency", render: r => <b>{r.ccy}</b> },
            ...(["budget", "q3Plan", "avgYtd", "closing", "historical"] as RateKey[]).map(k => ({ key: k, label: RATE_LABEL[k], align: "right" as const, render: (r: typeof FX_RATES[number]) => r[k].toFixed(r[k] > 10 ? 1 : 3) })),
          ]} />
        </Card>
        <Card title="Translation Rules" subtitle="Applied identically to plan, forecast and actuals" pad={false}>
          <DataTable rows={TRANSLATION_RULES} cols={[
            { key: "item", label: "Item", render: r => <b>{r.item}</b> },
            { key: "rate", label: "Rate" },
            { key: "note", label: "Note" },
          ]} />
        </Card>
      </TwoCol>

      <Card title="Entity Translation & CTA ($M)" subtitle={`Non-USD revenue re-translated at ${view === "budget" ? "budget" : "Q3 plan"} rates: ${m(selTotal, 0)}`} pad={false}
        right={<SegmentedToggle size="sm" options={[{ value: "budget", label: "Budget rates" }, { value: "q3Plan", label: "Q3 plan rates" }]} value={view} onChange={setView} />}>
        <DataTable rows={atView} cols={[
          { key: "entity", label: "Entity", render: r => <b>{r.entity}</b> },
          { key: "ccy", label: "Ccy" },
          { key: "localRevenue", label: "Revenue (local, M)", align: "right", render: r => r.localRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 }) },
          { key: "atSelected", label: `USD @ ${view === "budget" ? "Budget" : "Q3 Plan"}`, align: "right", render: r => m(r.atSelected) },
          { key: "usdAtAverage", label: "USD @ Avg", align: "right", render: r => m(r.usdAtAverage) },
          { key: "fxImpact", label: "FX vs Budget", align: "right", render: r => <span style={{ color: r.fxImpact < 0 ? "#B91C1C" : "#047857" }}>{m(r.fxImpact)}</span> },
          { key: "cta", label: "CTA", align: "right", render: r => <b style={{ color: r.cta < 0 ? "#B91C1C" : "#047857" }}>{m(r.cta)}</b> },
        ]} />
      </Card>
    </>
  );
}
