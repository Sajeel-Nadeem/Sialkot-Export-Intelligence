import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { PageHeading } from "@/components/page-heading";
import { getDb } from "@/lib/db";
import { companies, countries, hsCodes, products, shipmentSources, shipments } from "@/lib/db/schema";
import { z } from "zod";

export default async function ShipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const exporter = alias(companies, "shipment_exporter");
  const buyer = alias(companies, "shipment_buyer");
  const destination = alias(countries, "shipment_destination");
  const [record] = await getDb().select({
    id: shipments.id, date: shipments.shipmentDate, exporterId: exporter.id, exporter: exporter.name,
    buyerId: buyer.id, buyer: buyer.name, product: products.name, code: hsCodes.code, codeDescription: hsCodes.description,
    origin: countries.name, destination: destination.name, quantity: shipments.quantity, unit: shipments.quantityUnit,
    value: shipments.reportedValue, currency: shipments.currency, source: shipmentSources.name, sourceUrl: shipmentSources.sourceUrl,
    mode: shipments.transportMode, confidence: shipments.confidenceScore, demo: shipments.isDemo, originalData: shipments.originalData,
  }).from(shipments)
    .innerJoin(exporter, eq(exporter.id, shipments.exporterCompanyId))
    .innerJoin(buyer, eq(buyer.id, shipments.buyerCompanyId))
    .innerJoin(products, eq(products.id, shipments.productId))
    .leftJoin(hsCodes, eq(hsCodes.id, shipments.hsCodeId))
    .innerJoin(countries, eq(countries.id, shipments.originCountryId))
    .innerJoin(destination, eq(destination.id, shipments.destinationCountryId))
    .leftJoin(shipmentSources, eq(shipmentSources.id, shipments.sourceId))
    .where(eq(shipments.id, id)).limit(1);
  if (!record) notFound();
  return <>
    <PageHeading title="Shipment record" description={`Record ${record.id}`} action={<Link className="button" href="/shipments">Back to shipments</Link>} />
    {record.demo && <div className="notice">Demonstration shipment. This record is illustrative and not verified real-world trade data.</div>}
    <section className="card"><div className="metric-list">
      <div className="metric-row"><span>Shipment date</span><strong>{record.date}</strong></div>
      <div className="metric-row"><span>Exporter</span><strong><Link href={`/companies/${record.exporterId}`}>{record.exporter}</Link></strong></div>
      <div className="metric-row"><span>Buyer</span><strong><Link href={`/companies/${record.buyerId}`}>{record.buyer}</Link></strong></div>
      <div className="metric-row"><span>Product</span><strong>{record.product}</strong></div>
      <div className="metric-row"><span>HS code</span><strong>{record.code ? `${record.code} — ${record.codeDescription}` : "Not recorded"}</strong></div>
      <div className="metric-row"><span>Route</span><strong>{record.origin} → {record.destination}</strong></div>
      <div className="metric-row"><span>Quantity</span><strong>{record.quantity} {record.unit}</strong></div>
      <div className="metric-row"><span>Reported value</span><strong>{record.value} {record.currency}</strong></div>
      <div className="metric-row"><span>Transport / source</span><strong>{[record.mode, record.source].filter(Boolean).join(" · ") || "Not recorded"}{record.sourceUrl && <> · <a href={record.sourceUrl} target="_blank" rel="noreferrer">Open source</a></>}</strong></div>
      <div className="metric-row"><span>Confidence score</span><strong>{record.confidence ?? "Not recorded"}</strong></div>
    </div></section>
  </>;
}
