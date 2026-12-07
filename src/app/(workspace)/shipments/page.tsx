import Link from "next/link";
import { asc } from "drizzle-orm";
import { saveSearchAction } from "@/app/actions/workspace";
import { EmptyState, PageHeading } from "@/components/page-heading";
import { getDb } from "@/lib/db";
import { countries, shipmentSources, shipments } from "@/lib/db/schema";
import { countShipments, queryShipments, sanitizeShipmentFilters } from "@/lib/shipment-queries";
import { formatNumber } from "@/lib/utils";

const PAGE_SIZE = 25;

export default async function ShipmentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const filters = sanitizeShipmentFilters(params);
  const page = Math.max(1, Number(params.page) || 1);
  const db = getDb();
  const [rows, [total], countryOptions, sources, currencies] = await Promise.all([
    queryShipments(filters, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    countShipments(filters),
    db.select({ id: countries.id, name: countries.name }).from(countries).orderBy(asc(countries.name)),
    db.select({ id: shipmentSources.id, name: shipmentSources.name }).from(shipmentSources).orderBy(asc(shipmentSources.name)),
    db.selectDistinct({ currency: shipments.currency }).from(shipments).orderBy(asc(shipments.currency)),
  ]);
  const totalPages = Math.max(1, Math.ceil(Number(total.value) / PAGE_SIZE));
  const current = new URLSearchParams(Object.entries(params).flatMap(([key, value]) => typeof value === "string" && key !== "page" ? [[key, value]] : []));
  const exportUrl = `/api/shipments/export?${current.toString()}`;
  const serializedFilters = JSON.stringify(Object.fromEntries(current));
  return <>
    <PageHeading title="Shipment explorer" description="Search and analyze records while preserving each shipment's original currency." action={<><a href={exportUrl} className="button">Export filtered CSV</a><details className="add-menu"><summary className="button">Save search</summary><form action={saveSearchAction} className="add-company-form card"><label>Search name<input name="name" required minLength={2} maxLength={100} placeholder="e.g. Buyers for surgical tools" /></label><input type="hidden" name="searchType" value="shipments" /><input type="hidden" name="filters" value={serializedFilters} /><button className="button button-primary">Save filters</button></form></details></>} />
    <form className="filter-bar">
      <input name="exporter" placeholder="Exporter" defaultValue={filters.exporter} aria-label="Exporter" />
      <input name="buyer" placeholder="Buyer" defaultValue={filters.buyer} aria-label="Buyer" />
      <input name="product" placeholder="Product" defaultValue={filters.product} aria-label="Product" />
      <input name="hsCode" placeholder="HS code" defaultValue={filters.hsCode} aria-label="HS code" />
      <select name="origin" defaultValue={filters.origin}><option value="">All origins</option>{countryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <select name="destination" defaultValue={filters.destination}><option value="">All destinations</option>{countryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <input name="from" type="date" defaultValue={filters.from} aria-label="From date" />
      <input name="to" type="date" defaultValue={filters.to} aria-label="To date" />
      <select name="currency" defaultValue={filters.currency}><option value="">All currencies</option>{currencies.map((item) => <option key={item.currency} value={item.currency}>{item.currency}</option>)}</select>
      <select name="source" defaultValue={filters.source}><option value="">All data sources</option>{sources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <button className="button button-primary">Search shipments</button><Link className="button" href="/shipments">Reset</Link>
    </form>
    <section className="card">
      {rows.length ? <div className="table-wrap"><table><thead><tr><th>Date</th><th>Exporter → Buyer</th><th>Product / HS code</th><th>Origin → destination</th><th>Quantity</th><th>Reported value</th><th>Source</th></tr></thead><tbody>
        {rows.map((row) => <tr key={row.id}><td className="nowrap"><Link href={`/shipments/${row.id}`}>{row.date}</Link>{row.demo && <span className="badge demo">Demo</span>}</td><td><Link href={`/companies/${row.exporterId}`}>{row.exporter}</Link><span className="route-arrow">→</span><Link href={`/companies/${row.buyerId}`}>{row.buyer}</Link></td><td>{row.product}{row.code ? ` · ${row.code}` : ""}</td><td>{row.origin}<span className="route-arrow">→</span>{row.destination}</td><td className="num">{row.quantity} {row.unit}</td><td className="num">{row.value} {row.currency}</td><td>{row.source ?? "—"}</td></tr>)}
      </tbody></table></div> : <EmptyState title="No matching shipment records" description="Adjust your filters, import a CSV, or seed the database with clearly marked demonstration records." />}
      <div className="pagination"><span>{formatNumber(total.value)} matching records · Page {page} of {totalPages}</span><span className="pagination-links">{page > 1 && <Link className="button button-small" href={`?${new URLSearchParams({ ...Object.fromEntries(current), page: String(page - 1) })}`}>← Previous</Link>} {page < totalPages && <Link className="button button-small" href={`?${new URLSearchParams({ ...Object.fromEntries(current), page: String(page + 1) })}`}>Next →</Link>}</span></div>
    </section>
    <p className="page-footnote">Reported amounts retain the source currency. Different currencies are not added or compared.</p>
  </>;
}
