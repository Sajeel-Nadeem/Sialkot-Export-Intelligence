import { count, desc, eq, ilike, inArray, sql } from "drizzle-orm";
import { PageHeading } from "@/components/page-heading";
import { ActivityChart } from "@/components/charts";
import { getDb } from "@/lib/db";
import { companies, shipments } from "@/lib/db/schema";
import { formatNumber } from "@/lib/utils";

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string | string[]; q?: string }> }) {
  const params = await searchParams;
  const rawIds = Array.isArray(params.ids) ? params.ids : params.ids ? [params.ids] : [];
  const ids = [...new Set(rawIds.filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)))].slice(0, 4);
  const db = getDb();
  const options = await db.select({ id: companies.id, name: companies.name }).from(companies)
    .where(params.q ? ilike(companies.name, `%${params.q.slice(0, 100)}%`) : undefined).orderBy(companies.name).limit(100);
  const selected = ids.length ? await db.select({ id: companies.id, name: companies.name }).from(companies).where(inArray(companies.id, ids)) : [];
  const candidates = [...new Map([...selected, ...options].map((item) => [item.id, item])).values()];
  const metrics = await Promise.all(selected.map(async (company) => {
    const [shipmentsCount] = await db.select({ value: count() }).from(shipments).where(eq(shipments.exporterCompanyId, company.id));
    const [buyers] = await db.select({ value: count(sql`distinct ${shipments.buyerCompanyId}`) }).from(shipments).where(eq(shipments.exporterCompanyId, company.id));
    const [destinations] = await db.select({ value: count(sql`distinct ${shipments.destinationCountryId}`) }).from(shipments).where(eq(shipments.exporterCompanyId, company.id));
    const [productCount] = await db.select({ value: count(sql`distinct ${shipments.productId}`) }).from(shipments).where(eq(shipments.exporterCompanyId, company.id));
    const values = await db.select({ currency: shipments.currency, value: sql<string>`sum(${shipments.reportedValue})` }).from(shipments)
      .where(eq(shipments.exporterCompanyId, company.id)).groupBy(shipments.currency).orderBy(desc(sql`sum(${shipments.reportedValue})`));
    const activity = await db.select({ month: sql<string>`to_char(date_trunc('month', ${shipments.shipmentDate}::date), 'Mon YY')`, records: count() })
      .from(shipments).where(eq(shipments.exporterCompanyId, company.id))
      .groupBy(sql`date_trunc('month', ${shipments.shipmentDate}::date)`)
      .orderBy(sql`date_trunc('month', ${shipments.shipmentDate}::date)`).limit(12);
    return { company, shipmentsCount: shipmentsCount.value, buyers: buyers.value, destinations: destinations.value, productCount: productCount.value, values, activity };
  }));
  return <>
    <PageHeading title="Company comparison" description="Compare exporter record activity using the data available in this workspace." />
    <form className="card" method="get" style={{ marginBottom: 15 }}>
      <label style={{ display: "grid", gap: 7, color: "#66736c", fontSize: 11, maxWidth: 450 }}>Find company
        <input name="q" defaultValue={params.q} placeholder="Search companies by name" />
      </label>
      <label style={{ display: "grid", gap: 7, color: "#66736c", fontSize: 11, maxWidth: 450, marginTop: 12 }}>Select up to four companies to compare (Ctrl/Cmd-click for multiple)
        <select name="ids" multiple size={5} defaultValue={ids}>{candidates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      </label>
      <button className="button button-primary" style={{ marginTop: 12 }}>Compare selected</button>
    </form>
    {!metrics.length ? <section className="card"><div className="empty-state"><div className="empty-icon">↔</div><h3>Select companies to compare</h3><p>Choose companies from the list to see metrics computed from their exporter shipment records.</p></div></section> :
      <><section className="card"><div className="card-title"><div><h2>Recorded exporter activity</h2><p>Shipment counts and values are observations in this dataset.</p></div></div><div className="table-wrap"><table><thead><tr><th>Company</th><th>Shipment records</th><th>Distinct buyers</th><th>Destinations</th><th>Recorded products</th><th>Reported values (by currency)</th></tr></thead><tbody>
        {metrics.map((item) => <tr key={item.company.id}><td>{item.company.name}</td><td>{formatNumber(item.shipmentsCount)}</td><td>{formatNumber(item.buyers)}</td><td>{formatNumber(item.destinations)}</td><td>{formatNumber(item.productCount)}</td><td>{item.values.length ? item.values.map((value) => `${Number(value.value).toLocaleString()} ${value.currency}`).join(" · ") : "—"}</td></tr>)}
      </tbody></table></div></section>
      <div className="dashboard-grid equal" style={{ marginTop: 14 }}>{metrics.map((item) => <section key={item.company.id} className="card"><div className="card-title"><div><h2>{item.company.name}</h2><p>Recorded shipments by month</p></div></div><ActivityChart data={item.activity} /></section>)}</div>
      <div className="notice" style={{ marginTop: 14 }}>Reported values remain grouped by original currency. No exchange rate conversion or cross-currency comparison is performed.</div></>}
  </>;
}
