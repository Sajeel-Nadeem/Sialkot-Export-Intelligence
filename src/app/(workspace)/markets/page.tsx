import { and, count, desc, eq, sql } from "drizzle-orm";
import { ActivityChart, RankingChart } from "@/components/charts";
import { PageHeading } from "@/components/page-heading";
import { getDb } from "@/lib/db";
import { countries, hsCodes, products, shipments } from "@/lib/db/schema";
import { formatNumber } from "@/lib/utils";
import { z } from "zod";

export default async function MarketsPage({ searchParams }: { searchParams: Promise<{ product?: string; hs?: string }> }) {
  const params = await searchParams;
  const db = getDb();
  const filters = [
    params.product && z.string().uuid().safeParse(params.product).success ? eq(shipments.productId, params.product) : undefined,
    params.hs && z.string().uuid().safeParse(params.hs).success ? eq(shipments.hsCodeId, params.hs) : undefined,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));
  const where = filters.length ? and(...filters) : undefined;
  const markets = await db.select({
    id: countries.id, name: countries.name, count: count(),
    buyers: count(sql`distinct ${shipments.buyerCompanyId}`),
    exporters: count(sql`distinct ${shipments.exporterCompanyId}`),
  }).from(shipments).innerJoin(countries, eq(countries.id, shipments.destinationCountryId))
    .where(where).groupBy(countries.id).orderBy(desc(count()));
  const recentTrend = await db.select({
    month: sql<string>`to_char(date_trunc('month', ${shipments.shipmentDate}::date), 'Mon YY')`,
    records: count(),
  }).from(shipments).where(where)
    .groupBy(sql`date_trunc('month', ${shipments.shipmentDate}::date)`)
    .orderBy(sql`date_trunc('month', ${shipments.shipmentDate}::date)`).limit(12);
  const productsList = await db.select({ id: products.id, name: products.name }).from(products).orderBy(products.name);
  const codesList = await db.select({ id: hsCodes.id, code: hsCodes.code, description: hsCodes.description }).from(hsCodes).orderBy(hsCodes.code);
  const productCounts = await db.select({ name: products.name, count: count() }).from(shipments)
    .innerJoin(products, eq(products.id, shipments.productId)).where(where).groupBy(products.name).orderBy(desc(count())).limit(8);
  const [recordTotal] = await db.select({ value: count() }).from(shipments).where(where);
  return <>
    <PageHeading title="Market research" description="Explore destination countries and product activity in recorded shipments." />
    <div className="notice">Shipment counts describe records available in this dataset only. They are not estimates of total country demand, market size, or purchasing intent.</div>
    <form className="filter-bar">
      <select name="product" defaultValue={params.product ?? ""}><option value="">All products</option>{productsList.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <select name="hs" defaultValue={params.hs ?? ""}><option value="">All HS codes</option>{codesList.map((item) => <option key={item.id} value={item.id}>{item.code} — {item.description}</option>)}</select>
      <button className="button button-primary">Explore market records</button><a className="button" href="/markets">Reset</a>
    </form>
    <div className="stat-grid" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
      <div className="stat-card"><span className="stat-label">Matching shipment records</span><strong className="stat-value">{formatNumber(recordTotal.value)}</strong></div>
      <div className="stat-card"><span className="stat-label">Recorded destination countries</span><strong className="stat-value">{formatNumber(markets.length)}</strong></div>
      <div className="stat-card"><span className="stat-label">Recorded products</span><strong className="stat-value">{formatNumber(productCounts.length)}</strong></div>
    </div>
    <div className="dashboard-grid equal">
      <section className="card"><div className="card-title"><div><h2>Shipment activity over time</h2><p>Number of records by shipment month</p></div></div><ActivityChart data={recentTrend} /></section>
      <section className="card"><div className="card-title"><div><h2>Frequently recorded products</h2><p>Record counts, not market demand</p></div></div><RankingChart data={productCounts} /></section>
    </div>
    <section className="card"><div className="card-title"><div><h2>Destination markets</h2><p>Recorded buyers, exporters, and shipments by destination</p></div></div>
      {markets.length ? <div className="table-wrap"><table><thead><tr><th>Destination country</th><th>Shipment records</th><th>Unique buyers in records</th><th>Unique exporters in records</th></tr></thead><tbody>{markets.map((row) => <tr key={row.id}><td>{row.name}</td><td>{formatNumber(row.count)}</td><td>{formatNumber(row.buyers)}</td><td>{formatNumber(row.exporters)}</td></tr>)}</tbody></table></div> : <p className="form-footnote" style={{ padding: 18 }}>No matching destination activity is recorded.</p>}
    </section>
  </>;
}
