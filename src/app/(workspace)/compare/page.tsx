import { ArrowLeftRight } from "lucide-react";
import { count, countDistinct, desc, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import { EmptyState, PageHeading } from "@/components/page-heading";
import { ActivityChart } from "@/components/charts";
import { CompareCompanyPicker, type CompareCandidate } from "@/components/compare-company-picker";
import { getDb } from "@/lib/db";
import { companies, companyRoles, countries, shipments } from "@/lib/db/schema";
import { formatNumber } from "@/lib/utils";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  const params = await searchParams;
  const rawIds = Array.isArray(params.ids) ? params.ids : params.ids ? [params.ids] : [];
  const ids = [...new Set(rawIds.filter((id) => UUID.test(id)))].slice(0, 4);
  const db = getDb();

  const candidates = await db.select({
    id: companies.id,
    name: companies.name,
    city: companies.city,
    country: countries.name,
    verified: companies.isVerified,
    demo: companies.isDemo,
    shipmentCount: countDistinct(shipments.id),
    buyerCount: countDistinct(shipments.buyerCompanyId),
    destinationCount: countDistinct(shipments.destinationCountryId),
    productCount: countDistinct(shipments.productId),
  }).from(companies)
    .leftJoin(countries, eq(countries.id, companies.countryId))
    .leftJoin(shipments, eq(shipments.exporterCompanyId, companies.id))
    .leftJoin(companyRoles, eq(companyRoles.companyId, companies.id))
    .where(or(eq(companyRoles.role, "exporter"), isNotNull(shipments.id)))
    .groupBy(companies.id, countries.name)
    .orderBy(desc(countDistinct(shipments.id)), companies.name)
    .limit(300);

  const candidateIds = new Set(candidates.map((company) => company.id));
  const validIds = ids.filter((id) => candidateIds.has(id));
  const selected = validIds.length
    ? await db.select({ id: companies.id, name: companies.name }).from(companies).where(inArray(companies.id, validIds))
    : [];
  const selectedIds = selected.map((company) => company.id);
  const selectedMetrics = await Promise.all(selected.map(async (company) => {
    const [shipmentsCount] = await db.select({ value: count() }).from(shipments).where(eq(shipments.exporterCompanyId, company.id));
    const [buyers] = await db.select({ value: countDistinct(shipments.buyerCompanyId) }).from(shipments).where(eq(shipments.exporterCompanyId, company.id));
    const [destinations] = await db.select({ value: countDistinct(shipments.destinationCountryId) }).from(shipments).where(eq(shipments.exporterCompanyId, company.id));
    const [productCount] = await db.select({ value: countDistinct(shipments.productId) }).from(shipments).where(eq(shipments.exporterCompanyId, company.id));
    const values = await db.select({ currency: shipments.currency, value: sql<string>`sum(${shipments.reportedValue})` }).from(shipments)
      .where(eq(shipments.exporterCompanyId, company.id)).groupBy(shipments.currency).orderBy(desc(sql`sum(${shipments.reportedValue})`));
    const activity = await db.select({ month: sql<string>`to_char(date_trunc('month', ${shipments.shipmentDate}::date), 'Mon YY')`, records: count() })
      .from(shipments).where(eq(shipments.exporterCompanyId, company.id))
      .groupBy(sql`date_trunc('month', ${shipments.shipmentDate}::date)`)
      .orderBy(sql`date_trunc('month', ${shipments.shipmentDate}::date)`).limit(12);
    return { company, shipmentsCount: shipmentsCount.value, buyers: buyers.value, destinations: destinations.value, productCount: productCount.value, values, activity };
  }));

  const pickerCandidates: CompareCandidate[] = candidates.map((item) => ({
    id: item.id,
    name: item.name,
    city: item.city,
    country: item.country,
    verified: item.verified,
    demo: item.demo,
    shipments: Number(item.shipmentCount),
    buyers: Number(item.buyerCount),
    destinations: Number(item.destinationCount),
    products: Number(item.productCount),
  }));

  return <>
    <PageHeading title="Company comparison" description="Build a side-by-side view of exporter activity using the trade records available in your workspace." />

    <CompareCompanyPicker companies={pickerCandidates} selectedIds={selectedIds} />

    {!selectedMetrics.length ? <section className="card compare-empty-results">
      <EmptyState icon={ArrowLeftRight} title="Your comparison will appear here" description="Select at least two exporters above. We'll compare their recorded shipments, buyer relationships, destination markets, products and reported values." />
    </section> : <>
      <section className="card compare-results-card">
        <div className="card-title"><div><h2>Recorded exporter activity</h2><p>Metrics reflect shipment records currently stored in this workspace.</p></div><span className="compare-result-count">{selectedMetrics.length} selected</span></div>
        <div className="table-wrap"><table><thead><tr><th>Company</th><th>Shipment records</th><th>Distinct buyers</th><th>Destinations</th><th>Recorded products</th><th>Reported values (by currency)</th></tr></thead><tbody>
          {selectedMetrics.map((item) => <tr key={item.company.id}><td>{item.company.name}</td><td>{formatNumber(item.shipmentsCount)}</td><td>{formatNumber(item.buyers)}</td><td>{formatNumber(item.destinations)}</td><td>{formatNumber(item.productCount)}</td><td>{item.values.length ? item.values.map((value) => `${Number(value.value).toLocaleString()} ${value.currency}`).join(" · ") : "—"}</td></tr>)}
        </tbody></table></div>
      </section>
      <div className="dashboard-grid equal compare-chart-grid">{selectedMetrics.map((item) => <section key={item.company.id} className="card"><div className="card-title"><div><h2>{item.company.name}</h2><p>Recorded shipments by month</p></div></div><ActivityChart data={item.activity} /></section>)}</div>
      <div className="notice compare-currency-note">Reported values remain grouped by original currency. No exchange-rate conversion or cross-currency comparison is performed. Demo records may be included if selected companies have demo shipments.</div>
    </>}
  </>;
}
