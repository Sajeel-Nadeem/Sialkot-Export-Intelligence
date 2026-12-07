import Link from "next/link";
import { count, desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { Activity } from "lucide-react";
import { ActivityChart, DistributionChart, RankingChart } from "@/components/charts";
import { EmptyState, PageHeading } from "@/components/page-heading";
import { getDb } from "@/lib/db";
import { companies, companyRoles, countries, productCategories, products, shipments } from "@/lib/db/schema";
import { formatNumber } from "@/lib/utils";

export default async function DashboardPage() {
  const db = getDb();
  const [companyCount] = await db.select({ value: count() }).from(companies);
  const [shipmentCount] = await db.select({ value: count() }).from(shipments);
  const [productCount] = await db.select({ value: count() }).from(products);
  const [exporterCount] = await db.select({ value: count(sql`distinct ${companyRoles.companyId}`) }).from(companyRoles).where(eq(companyRoles.role, "exporter"));
  const [buyerCount] = await db.select({ value: count(sql`distinct ${companyRoles.companyId}`) }).from(companyRoles).where(eq(companyRoles.role, "buyer"));
  const [destinationCount] = await db.select({ value: count(sql`distinct ${shipments.destinationCountryId}`) }).from(shipments);
  const exporters = alias(companies, "exporters");
  const buyers = alias(companies, "buyers");
  const recent = await db.select({
    id: shipments.id, date: shipments.shipmentDate, exporter: exporters.name,
    buyer: buyers.name, product: products.name, country: countries.name, demo: shipments.isDemo,
  }).from(shipments)
    .innerJoin(exporters, eq(shipments.exporterCompanyId, exporters.id))
    .innerJoin(buyers, eq(shipments.buyerCompanyId, buyers.id))
    .innerJoin(products, eq(shipments.productId, products.id))
    .innerJoin(countries, eq(shipments.destinationCountryId, countries.id))
    .orderBy(desc(shipments.shipmentDate)).limit(7);
  const destinations = await db.select({ name: countries.name, count: count() }).from(shipments)
    .innerJoin(countries, eq(shipments.destinationCountryId, countries.id))
    .groupBy(countries.name).orderBy(desc(count())).limit(5);
  const topProducts = await db.select({ name: products.name, count: count() }).from(shipments)
    .innerJoin(products, eq(shipments.productId, products.id))
    .groupBy(products.name).orderBy(desc(count())).limit(5);
  const categories = await db.select({ name: productCategories.name, count: count() }).from(shipments)
    .innerJoin(products, eq(shipments.productId, products.id))
    .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
    .groupBy(productCategories.name).orderBy(desc(count())).limit(5);
  const exporterActivity = await db.select({ name: companies.name, count: count() }).from(shipments)
    .innerJoin(companies, eq(shipments.exporterCompanyId, companies.id))
    .groupBy(companies.name).orderBy(desc(count())).limit(5);
  const activity = await db.select({
    month: sql<string>`to_char(date_trunc('month', ${shipments.shipmentDate}::date), 'Mon YY')`,
    records: count(),
  }).from(shipments).groupBy(sql`date_trunc('month', ${shipments.shipmentDate}::date)`)
    .orderBy(sql`date_trunc('month', ${shipments.shipmentDate}::date)`).limit(12);

  return <>
    <PageHeading title="Export overview" description="A data-backed view of the companies, shipments, and markets in your workspace." />
    <div className="stat-grid">
      {[
        ["Companies", companyCount.value], ["Exporters", exporterCount.value], ["Buyers", buyerCount.value],
        ["Shipment records", shipmentCount.value], ["Products", productCount.value], ["Destinations", destinationCount.value],
      ].map(([label, value]) => <div className="stat-card" key={label}><span className="stat-label">{label}</span><strong className="stat-value">{formatNumber(value as number)}</strong></div>)}
    </div>
    {!Number(shipmentCount.value) && <div className="notice">No shipment records yet. Import your own dataset or run the seed script to load clearly labeled demonstration records.</div>}
    <div className="dashboard-grid">
      <section className="card"><div className="card-title"><div><h2>Shipment activity</h2><p>Recorded shipments by month</p></div><Activity size={17} className="card-icon" /></div><ActivityChart data={activity} /></section>
      <section className="card"><div className="card-title"><div><h2>Destinations</h2><p>Shipment records by destination</p></div></div><DistributionChart data={destinations} /></section>
    </div>
    <div className="dashboard-grid equal">
      <section className="card"><div className="card-title"><div><h2>Frequently recorded products</h2><p>Based on shipment record counts, not total demand.</p></div></div><RankingChart data={topProducts} /></section>
      <section className="card"><div className="card-title"><div><h2>Product category distribution</h2><p>Share of records by product category</p></div></div><DistributionChart data={categories} /></section>
    </div>
    <div className="dashboard-grid equal">
      <section className="card"><div className="card-title"><div><h2>Exporter activity</h2><p>Most frequent exporters in recorded shipments</p></div></div><RankingChart data={exporterActivity} /></section>
      <section className="card"><div className="card-title"><div><h2>Recent shipment records</h2><p>Latest activity in this dataset</p></div><Link href="/shipments" className="button">View all</Link></div>
        {recent.length ? <div className="table-wrap"><table><thead><tr><th>Date</th><th>Product</th><th>Exporter / buyer</th><th>Destination</th></tr></thead><tbody>{recent.map((row) => <tr key={row.id}><td className="nowrap">{row.date}{row.demo && <span className="badge demo">Demo</span>}</td><td>{row.product}</td><td>{row.exporter}<span className="route-arrow">→</span>{row.buyer}</td><td>{row.country}</td></tr>)}</tbody></table></div> : <EmptyState title="No activity to show" description="Shipment rows will appear here after records have been imported." />}
      </section>
    </div>
    <p className="page-footnote">Statistics summarize records available in this database; they do not represent total international market demand.</p>
  </>;
}
