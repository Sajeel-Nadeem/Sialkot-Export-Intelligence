import Link from "next/link";
import { and, asc, countDistinct, desc, eq, ilike, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { addLeadItemAction, toggleSavedCompanyAction } from "@/app/actions/workspace";
import { EmptyState, PageHeading } from "@/components/page-heading";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { buyerLeadLists, companies, companyRoles, countries, hsCodes, products, savedCompanies, shipments } from "@/lib/db/schema";
import { formatNumber } from "@/lib/utils";
import { z } from "zod";

const PAGE_SIZE = 20;

export default async function BuyersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const rawCountryId = typeof params.country === "string" ? params.country : "";
  const countryId = z.string().uuid().safeParse(rawCountryId).success ? rawCountryId : "";
  const productQuery = typeof params.product === "string" ? params.product.trim() : "";
  const hsQuery = typeof params.hs === "string" ? params.hs.trim() : "";
  const exporterQuery = typeof params.exporter === "string" ? params.exporter.trim() : "";
  const page = Math.max(1, Number(params.page) || 1);
  const db = getDb();
  const exporter = alias(companies, "buyer_search_exporter");
  const base = [
    eq(companyRoles.role, "buyer"),
    q ? ilike(companies.name, `%${q}%`) : undefined,
    countryId ? eq(companies.countryId, countryId) : undefined,
    productQuery ? ilike(products.name, `%${productQuery}%`) : undefined,
    hsQuery ? ilike(hsCodes.code, `%${hsQuery}%`) : undefined,
    exporterQuery ? ilike(exporter.name, `%${exporterQuery}%`) : undefined,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));
  const where = and(...base);
  const [total] = await db.select({ value: countDistinct(companies.id) }).from(companies)
    .innerJoin(companyRoles, eq(companyRoles.companyId, companies.id))
    .leftJoin(shipments, eq(shipments.buyerCompanyId, companies.id))
    .leftJoin(products, eq(products.id, shipments.productId))
    .leftJoin(hsCodes, eq(hsCodes.id, shipments.hsCodeId))
    .leftJoin(exporter, eq(exporter.id, shipments.exporterCompanyId))
    .where(where);
  const rows = await db.selectDistinct({
    id: companies.id, name: companies.name, city: companies.city, country: countries.name, demo: companies.isDemo,
    shipmentCount: countDistinct(shipments.id),
  }).from(companies)
    .innerJoin(companyRoles, eq(companyRoles.companyId, companies.id))
    .leftJoin(countries, eq(countries.id, companies.countryId))
    .leftJoin(shipments, eq(shipments.buyerCompanyId, companies.id))
    .leftJoin(products, eq(products.id, shipments.productId))
    .leftJoin(hsCodes, eq(hsCodes.id, shipments.hsCodeId))
    .leftJoin(exporter, eq(exporter.id, shipments.exporterCompanyId))
    .where(where).groupBy(companies.id, countries.name)
    .orderBy(desc(countDistinct(shipments.id)), asc(companies.name))
    .limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE);
  const user = await requireUser();
  const [saved, lists, countryOptions] = await Promise.all([
    rows.length ? db.select({ companyId: savedCompanies.companyId }).from(savedCompanies)
      .where(and(eq(savedCompanies.userId, user.id), inArray(savedCompanies.companyId, rows.map((row) => row.id)))) : Promise.resolve([]),
    db.select({ id: buyerLeadLists.id, name: buyerLeadLists.name }).from(buyerLeadLists).where(eq(buyerLeadLists.userId, user.id)).orderBy(asc(buyerLeadLists.name)),
    db.select({ id: countries.id, name: countries.name }).from(countries).orderBy(asc(countries.name)),
  ]);
  const savedSet = new Set(saved.map((item) => item.companyId));
  const totalPages = Math.max(1, Math.ceil(Number(total.value) / PAGE_SIZE));
  const pageQuery = (target: number) => {
    const query = new URLSearchParams(Object.entries(params).flatMap(([key, value]) => typeof value === "string" && key !== "page" ? [[key, value]] : []));
    query.set("page", String(target));
    return query.toString();
  };
  return <>
    <PageHeading title="Buyer discovery" description="Find buyers connected to recorded trade activity and organize your research." />
    <form className="filter-bar">
      <input className="search-input" name="q" placeholder="Buyer name" defaultValue={q} aria-label="Buyer name" />
      <select name="country" defaultValue={countryId}><option value="">All countries</option>{countryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <input name="product" placeholder="Product" defaultValue={productQuery} aria-label="Product" />
      <input name="hs" placeholder="HS code" defaultValue={hsQuery} aria-label="HS code" />
      <input name="exporter" placeholder="Connected exporter" defaultValue={exporterQuery} aria-label="Connected exporter" />
      <button className="button button-primary">Find buyers</button><Link className="button" href="/buyers">Reset</Link>
    </form>
    {!lists.length && <div className="notice">Create a buyer lead list to add companies directly from search results. Start under <Link href="/leads">Buyer lead lists</Link>.</div>}
    <section className="card">
      {rows.length ? <div className="table-wrap"><table><thead><tr><th>Buyer</th><th>Location</th><th>Shipment records</th><th>Research actions</th></tr></thead><tbody>
        {rows.map((row) => <tr key={row.id}><td><Link href={`/companies/${row.id}`}>{row.name}</Link>{row.demo && <span className="badge demo">Demo</span>}</td><td>{[row.city, row.country].filter(Boolean).join(", ") || "—"}</td><td>{formatNumber(row.shipmentCount)}</td><td><div className="button-row">
          <form action={toggleSavedCompanyAction}><input type="hidden" name="companyId" value={row.id} /><button className="button" type="submit">{savedSet.has(row.id) ? "Unsave" : "Save"}</button></form>
          {lists.length > 0 && <form action={addLeadItemAction} className="inline-form"><input type="hidden" name="companyId" value={row.id} /><select name="listId" aria-label={`Add ${row.name} to a list`} required defaultValue=""><option value="" disabled>Add to list</option>{lists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}</select><button className="button" type="submit">Add</button></form>}
        </div></td></tr>)}
      </tbody></table></div> : <EmptyState title="No matching buyers" description="Buyers appear here only when present in company role records. Change your filters or import more records." />}
      <div className="pagination"><span>{formatNumber(total.value)} buyers · Page {page} of {totalPages}</span><span className="pagination-links">{page > 1 && <Link className="button button-small" href={`?${pageQuery(page - 1)}`}>← Previous</Link>} {page < totalPages && <Link className="button button-small" href={`?${pageQuery(page + 1)}`}>Next →</Link>}</span></div>
    </section>
    <p className="page-footnote">Buyer connections indicate recorded shipment relationships, not verified current purchasing intent.</p>
  </>;
}
