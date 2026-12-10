"use client";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { ChartCard, SeriesConfig, ChartType } from "@/components/chart-picker";
import { MultiChart } from "@/components/multi-chart";
import { useDemoData, SourceChip, Card, DataTable, Insight, KpiGrid, TwoCol } from "@/components/demo/ui";
import { threeStatement } from "@/lib/crwd/model";

const m = (v: number, d = 0) => `$${v.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })}M`;
type TS = ReturnType<typeof threeStatement>;

export default function ThreeStatementPage() {
  const { data, source, table } = useDemoData<TS>("three-statement", threeStatement());
  const ents = data.entities, it = data.iterations;
  const tot = (k: keyof TS["entities"][number]) => ents.reduce((s, e) => s + (e[k] as number), 0);
  const last = it[it.length - 1];
  const chart = it.map(p => ({ name: `Pass ${p.pass}`, "Interest income ($M)": p.interest, "Change vs prior pass ($M)": p.delta }));

  return (
    <>
      <PageHeader title="Three-Statement & Cash by Entity" subtitle="P&L → balance sheet → cash flow per legal entity, with interest on cash solved iteratively · FY27 Q3 Forecast" sticky right={<SourceChip source={source} table={table} />} />

      <KpiGrid>
        <KpiCard label="Free Cash Flow — FY27" value={m(tot("fcf"))} delta={Number(((tot("fcf") / 1240 - 1) * 100).toFixed(1))} deltaLabel="vs FY26 ($1.24B)" status="positive" sparkData={[1070, 1240, tot("fcf")]} comparison={`${(tot("fcf") / tot("revenue") * 100).toFixed(1)}% of revenue`} />
        <KpiCard label="Closing Cash (Jan 2027)" value={`$${(tot("closingCash") / 1000).toFixed(2)}B`} delta={Number(((tot("closingCash") / tot("openingCash") - 1) * 100).toFixed(1))} deltaLabel="vs opening $5.23B" status="positive" sparkData={[4.3, 5.23, tot("closingCash") / 1000]} comparison="After buybacks & financing" />
        <KpiCard label="Interest Income on Cash" value={m(tot("interestIncome"))} delta={4.3} deltaLabel="% yield" status="neutral" sparkData={it.map(p => p.interest)} comparison="Solved with net income and cash" />
        <KpiCard label="Solver Passes" value={String(it.length)} delta={last.delta} deltaLabel="$M final change" status="positive" sparkData={it.map(p => p.delta)} comparison="Stops when change < $1K" />
      </KpiGrid>

      <Insight title="Circular links" recommendation="Keep the solver in a stored procedure called after each forecast run, and write each pass to the audit table so the result is reproducible.">
        Interest on cash depends on the closing cash balance, and closing cash depends on net income, which includes interest. Rather than a spreadsheet circular reference, the model iterates: it computes interest on the average cash balance, recalculates net income and cash flow, and repeats. It converges in <b>{it.length} passes</b>, with the final change under $1K. Because each pass is a set-based SQL statement across all entities, a full run takes seconds, and each pass is stored.
      </Insight>

      <TwoCol ratio="2fr 3fr">
        <ChartCard title="Convergence — Interest on Cash" subtitle="Each pass recalculates net income → cash → interest" chartId="cs-solver" defaultType="line" height={240} seriesNames={["Interest income ($M)", "Change vs prior pass ($M)"]}>
          {(series: SeriesConfig[], showLabels: boolean, h: number, globalType: ChartType, labelCfg: any) => (
            <MultiChart data={chart} series={series} globalType={globalType} height={h} xKey="name" labelConfig={labelCfg} yTickFormatter={(v: number) => `$${v.toFixed(0)}M`} tooltipFormatter={(v: number) => m(v, 3)} />
          )}
        </ChartCard>
        <Card title="Solver Passes" subtitle="Consolidated, USD" pad={false}>
          <DataTable rows={it} cols={[
            { key: "pass", label: "Pass", render: r => <b>{r.pass}</b> },
            { key: "interest", label: "Interest Income", align: "right", render: r => m(r.interest, 3) },
            { key: "closingCash", label: "Closing Cash", align: "right", render: r => m(r.closingCash, 1) },
            { key: "delta", label: "Change", align: "right", render: r => <span style={{ color: r.delta < 0.001 ? "#047857" : undefined }}>{m(r.delta, 4)}</span> },
          ]} />
        </Card>
      </TwoCol>

      <Card title="Entity Statements — FY27 Q3 Forecast (USD $M)" subtitle="P&L, cash flow and cash roll-forward by legal entity" pad={false}>
        <DataTable rows={[...ents, { entity: "Consolidated", ccy: "USD", revenue: tot("revenue"), ebit: tot("ebit"), interestIncome: tot("interestIncome"), netIncome: tot("netIncome"), openingCash: tot("openingCash"), cfo: tot("cfo"), capex: tot("capex"), fcf: tot("fcf"), closingCash: tot("closingCash"), iterations: it.length }]} cols={[
          { key: "entity", label: "Entity", render: r => <b>{r.entity}</b> },
          { key: "ccy", label: "Func. Ccy" },
          { key: "revenue", label: "Revenue", align: "right", render: r => m(r.revenue) },
          { key: "ebit", label: "Op. Income", align: "right", render: r => m(r.ebit) },
          { key: "interestIncome", label: "Interest", align: "right", render: r => m(r.interestIncome, 1) },
          { key: "netIncome", label: "Net Income", align: "right", render: r => m(r.netIncome) },
          { key: "openingCash", label: "Opening Cash", align: "right", render: r => m(r.openingCash) },
          { key: "cfo", label: "CFO", align: "right", render: r => m(r.cfo) },
          { key: "capex", label: "CapEx", align: "right", render: r => m(r.capex) },
          { key: "fcf", label: "FCF", align: "right", render: r => <b>{m(r.fcf)}</b> },
          { key: "closingCash", label: "Closing Cash", align: "right", render: r => m(r.closingCash) },
        ]} />
      </Card>
    </>
  );
}
