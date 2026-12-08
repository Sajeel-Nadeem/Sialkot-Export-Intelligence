import Link from "next/link";
import { and, asc, count, desc, eq, gte, ilike, lte } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { EmptyState, PageHeading } from "@/components/page-heading";
import { getDb } from "@/lib/db";
import { companies, countries, hsCodes, products, shipmentSources, shipments } from "@/lib/db/schema";
import { formatNumber } from "@/lib/utils";
import { z } from "zod";

const PAGE_SIZE = 25;

function clean(value: string | string[] | undefined, max = 120) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : "";
}
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value ? value : "";
}

export default async function TradeNetworkPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = {
    exporter: clean(params.exporter), buyer: clean(params.buyer), product: clean(params.product),
    hsCode: clean(params.hsCode, 30), destination: clean(params.destination),
    from: validDate(clean(params.from)), to: validDate(clean(params.to)),
    dataset: ["all", "demo", "non-demo"].includes(clean(params.dataset)) ? clean(params.dataset) : "all",
  };
  const from = filters.from && filters.to && filters.from > filters.to ? "" : filters.from;
  const to = filters.from && filters.to && filters.from > filters.to ? "" : filters.to;
  const rawPage = Number(params.page);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 100000) : 1;
  const db = getDb();
  const exporter = alias(companies, "network_exporter");
  const buyer = alias(companies, "network_buyer");
  const clauses = [
    filters.exporter ? ilike(exporter.name, `%${filters.exporter}%`) : undefined,
    filters.buyer ? ilike(buyer.name, `%${filters.buyer}%`) : undefined,
    filters.product ? ilike(products.name, `%${filters.product}%`) : undefined,
    filters.hsCode ? ilike(hsCodes.code, `%${filters.hsCode}%`) : undefined,
    z.string().uuid().safeParse(filters.destination).success ? eq(shipments.destinationCountryId, filters.destination) : undefined,
    from ? gte(shipments.shipmentDate, from) : undefined,
    to ? lte(shipments.shipmentDate, to) : undefined,
    filters.dataset === "demo" ? eq(shipments.isDemo, true) : undefined,
    filters.dataset === "non-demo" ? eq(shipments.isDemo, false) : undefined,
  ];
  const where = and(...clauses);
  const [rows, [total], [allCount], [demoCount], countryOptions] = await Promise.all([
    db.select({
      id: shipments.id, exporterId: exporter.id, exporter: exporter.name,
      buyerId: buyer.id, buyer: buyer.name, product: products.name, hsCode: hsCodes.code,
      destination: countries.name, date: shipments.shipmentDate, quantity: shipments.quantity,
      unit: shipments.quantityUnit, value: shipments.reportedValue, currency: shipments.currency,
      source: shipmentSources.name, confidence: shipments.confidenceScore, demo: shipments.isDemo,
    }).from(shipments)
      .innerJoin(exporter, eq(exporter.id, shipments.exporterCompanyId))
      .innerJoin(buyer, eq(buyer.id, shipments.buyerCompanyId))
      .innerJoin(products, eq(products.id, shipments.productId))
      .leftJoin(hsCodes, eq(hsCodes.id, shipments.hsCodeId))
      .innerJoin(countries, eq(countries.id, shipments.destinationCountryId))
      .leftJoin(shipmentSources, eq(shipmentSources.id, shipments.sourceId))
      .where(where).orderBy(desc(shipments.shipmentDate), asc(exporter.name))
      .limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.select({ value: count() }).from(shipments)
      .innerJoin(exporter, eq(exporter.id, shipments.exporterCompanyId))
      .innerJoin(buyer, eq(buyer.id, shipments.buyerCompanyId))
      .innerJoin(products, eq(products.id, shipments.productId))
      .leftJoin(hsCodes, eq(hsCodes.id, shipments.hsCodeId))
      .innerJoin(countries, eq(countries.id, shipments.destinationCountryId)).where(where),
    db.select({ value: count() }).from(shipments),
    db.select({ value: count() }).from(shipments).where(eq(shipments.isDemo, true)),
    db.select({ id: countries.id, name: countries.name }).from(countries).orderBy(asc(countries.name)),
  ]);
  const totalPages = Math.max(1, Math.ceil(Number(total.value) / PAGE_SIZE));
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, from, to })) if (value) query.set(key, value);
  const pageUrl = (target: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(target));
    return `?${next.toString()}`;
  };
  return <>
    <PageHeading title="Trade relationship explorer" description="Trace exporter → buyer → product → destination connections using the shipment records in your database." />
    <div className="notice">A row represents a recorded shipment, not proof of an ongoing business relationship. Demo records are illustrative and are never presented as verified trade data.</div>
    <div className="stat-grid cols-3">
      <div className="stat-card"><span className="stat-label">Shipment connections in database</span><strong className="stat-value">{formatNumber(allCount.value)}</strong></div>
      <div className="stat-card"><span className="stat-label">Demo shipment records</span><strong className="stat-value">{formatNumber(demoCount.value)}</strong></div>
      <div className="stat-card"><span className="stat-label">Matching connections</span><strong className="stat-value">{formatNumber(total.value)}</strong></div>
    </div>
    <form className="filter-bar">
      <input name="exporter" placeholder="Exporter name" defaultValue={filters.exporter} aria-label="Exporter name" />
      <input name="buyer" placeholder="Buyer name" defaultValue={filters.buyer} aria-label="Buyer name" />
      <input name="product" placeholder="Product" defaultValue={filters.product} aria-label="Product" />
      <input name="hsCode" placeholder="HS code" defaultValue={filters.hsCode} aria-label="HS code" />
      <select name="destination" defaultValue={filters.destination}><option value="">All destinations</option>{countryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <input name="from" type="date" defaultValue={from} aria-label="Shipment date from" />
      <input name="to" type="date" defaultValue={to} aria-label="Shipment date to" />
      <select name="dataset" defaultValue={filters.dataset} aria-label="Dataset type"><option value="all">All records</option><option value="demo">Demo records only</option><option value="non-demo">Non-demo records only</option></select>
      <button className="button button-primary">Apply filters</button><Link className="button" href="/network">Reset</Link>
    </form>
    <section className="card">
      {rows.length ? <div className="table-wrap"><table><thead><tr><th>Exporter → Buyer</th><th>Product / HS code</th><th>Destination</th><th>Shipment date</th><th>Quantity</th><th>Reported value</th><th>Source / confidence</th><th>Record</th></tr></thead><tbody>
        {rows.map((row) => <tr key={row.id}>
          <td><Link href={`/companies/${row.exporterId}`}>{row.exporter}</Link><span className="route-arrow">→</span><Link href={`/companies/${row.buyerId}`}>{row.buyer}</Link></td>
          <td>{row.product}{row.hsCode ? <span className="muted"> · {row.hsCode}</span> : ""}</td>
          <td>{row.destination}</td><td className="nowrap">{row.date}{row.demo && <span className="badge demo">Demo</span>}</td>
          <td className="num">{row.quantity} {row.unit}</td><td className="num">{row.value} {row.currency}</td>
          <td>{row.source ?? "Not recorded"}<span className="muted">{row.confidence ? ` · ${row.confidence}% confidence` : " · No confidence score"}</span></td>
          <td><Link className="button button-small" href={`/shipments/${row.id}`}>View evidence</Link></td>
        </tr>)}
      </tbody></table></div> : <EmptyState title="No matching trade connections" description="Try widening the filters or importing additional shipment records. Relationships appear here only when supported by records in your database." />}
      <div className="pagination"><span>{formatNumber(total.value)} matching shipment connections · Page {Math.min(page, totalPages)} of {totalPages}</span><span className="pagination-links">{page > 1 && <Link className="button button-small" href={pageUrl(page - 1)}>← Previous</Link>}{page < totalPages && <Link className="button button-small" href={pageUrl(page + 1)}>Next →</Link>}</span></div>
    </section>
    <p className="page-footnote">Open “View evidence” to inspect the full shipment record, including its source, confidence score and demo status. Reported values remain in their original currencies and are not combined.</p>
  </>;
}
