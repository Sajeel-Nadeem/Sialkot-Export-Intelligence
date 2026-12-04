import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { EmptyState, PageHeading } from "@/components/page-heading";
import { getDb } from "@/lib/db";
import { companies, countries, products, shipments } from "@/lib/db/schema";
import { formatNumber } from "@/lib/utils";

export default async function TradeNetworkPage() {
  const db = getDb();
  const exporter = alias(companies, "network_exporter");
  const buyer = alias(companies, "network_buyer");
  const rows = await db.select({
    id: shipments.id, exporterId: exporter.id, exporter: exporter.name,
    buyerId: buyer.id, buyer: buyer.name, product: products.name,
    destination: countries.name, date: shipments.shipmentDate, demo: shipments.isDemo,
  }).from(shipments).innerJoin(exporter, eq(exporter.id, shipments.exporterCompanyId))
    .innerJoin(buyer, eq(buyer.id, shipments.buyerCompanyId))
    .innerJoin(products, eq(products.id, shipments.productId))
    .innerJoin(countries, eq(countries.id, shipments.destinationCountryId))
    .orderBy(desc(shipments.shipmentDate)).limit(60);
  const [relationships] = await db.select({ count: count() }).from(shipments);
  return <>
    <PageHeading title="Trade network" description="Explore exporter–buyer–product–destination relationships documented by shipment records." />
    <div className="notice">Each relationship shown below is based on a shipment record, not a live business relationship or proof of current trade. Demo records are clearly identified.</div>
    <div className="stat-grid" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
      <div className="stat-card"><span className="stat-label">Recorded shipment connections</span><strong className="stat-value">{formatNumber(relationships.count)}</strong></div>
      <div className="stat-card"><span className="stat-label">Relationships shown</span><strong className="stat-value">{formatNumber(rows.length)}</strong></div>
    </div>
    <section className="card">
      {rows.length ? <div className="table-wrap"><table><thead><tr><th>Exporter</th><th></th><th>Buyer</th><th>Product</th><th>Destination country</th><th>Shipment date</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><Link href={`/companies/${row.exporterId}`}>{row.exporter}</Link></td><td style={{ color: "#176653", fontWeight: 700 }}>→</td><td><Link href={`/companies/${row.buyerId}`}>{row.buyer}</Link></td><td>{row.product}</td><td>{row.destination}</td><td>{row.date}{row.demo && <span className="badge demo">Demo</span>}</td></tr>)}</tbody></table></div> : <EmptyState title="No trade relationships recorded" description="Import shipment records or run the seed script to see actual database relationships represented here." />}
    </section>
  </>;
}
