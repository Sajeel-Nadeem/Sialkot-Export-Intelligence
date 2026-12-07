import Link from "next/link";
import { and, asc, countDistinct, desc, eq, ilike, or } from "drizzle-orm";
import { createCompanyAction } from "@/app/actions/workspace";
import { EmptyState, PageHeading } from "@/components/page-heading";
import { SubmitButton } from "@/components/submit-button";
import { getDb } from "@/lib/db";
import { companies, companyRoles, countries, productCategories, products, shipments } from "@/lib/db/schema";
import { formatNumber } from "@/lib/utils";
import { z } from "zod";

const PAGE_SIZE = 20;

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const rawCountryId = typeof params.country === "string" ? params.country : "";
  const countryId = z.string().uuid().safeParse(rawCountryId).success ? rawCountryId : "";
  const city = typeof params.city === "string" ? params.city.trim().slice(0, 100) : "";
  const roleOptions = ["manufacturer", "exporter", "importer", "buyer", "distributor", "other"] as const;
  const rawRole = typeof params.role === "string" ? params.role : "";
  const role = roleOptions.includes(rawRole as typeof roleOptions[number]) ? rawRole as typeof roleOptions[number] : "";
  const rawCategoryId = typeof params.category === "string" ? params.category : "";
  const categoryId = z.string().uuid().safeParse(rawCategoryId).success ? rawCategoryId : "";
  const rawPage = Number(params.page);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 100000) : 1;
  const db = getDb();
  const conditions = [
    q ? or(ilike(companies.name, `%${q}%`), ilike(companies.normalizedName, `%${q}%`)) : undefined,
    countryId ? eq(companies.countryId, countryId) : undefined,
    city ? ilike(companies.city, `%${city}%`) : undefined,
    role ? eq(companyRoles.role, role) : undefined,
    categoryId ? eq(productCategories.id, categoryId) : undefined,
  ].filter((value): value is NonNullable<typeof value> => Boolean(value));
  const where = conditions.length ? and(...conditions) : undefined;
  const [total] = await db.select({ value: countDistinct(companies.id) }).from(companies)
    .leftJoin(companyRoles, eq(companyRoles.companyId, companies.id))
    .leftJoin(shipments, or(eq(shipments.exporterCompanyId, companies.id), eq(shipments.buyerCompanyId, companies.id)))
    .leftJoin(products, eq(products.id, shipments.productId))
    .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
    .where(where);
  const rows = await db.selectDistinct({
    id: companies.id, name: companies.name, city: companies.city, verified: companies.isVerified, demo: companies.isDemo,
    country: countries.name, createdAt: companies.createdAt, updatedAt: companies.updatedAt,
  }).from(companies).leftJoin(countries, eq(countries.id, companies.countryId))
    .leftJoin(companyRoles, eq(companyRoles.companyId, companies.id))
    .leftJoin(shipments, or(eq(shipments.exporterCompanyId, companies.id), eq(shipments.buyerCompanyId, companies.id)))
    .leftJoin(products, eq(products.id, shipments.productId))
    .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
    .where(where)
    .orderBy(params.sort === "name" ? asc(companies.name) : desc(companies.updatedAt))
    .limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE);
  const roles = rows.length ? await db.select({ companyId: companyRoles.companyId, role: companyRoles.role }).from(companyRoles)
    .where(or(...rows.map((row) => eq(companyRoles.companyId, row.id)))) : [];
  const roleMap = new Map<string, string[]>();
  for (const item of roles) roleMap.set(item.companyId, [...(roleMap.get(item.companyId) ?? []), item.role]);
  const countryOptions = await db.select({ id: countries.id, name: countries.name }).from(countries).orderBy(asc(countries.name));
  const categoryOptions = await db.select({ id: productCategories.id, name: productCategories.name }).from(productCategories).orderBy(asc(productCategories.name));
  const totalPages = Math.max(1, Math.ceil(Number(total.value) / PAGE_SIZE));
  const currentQuery = new URLSearchParams(Object.entries(params).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []));

  return <>
    <PageHeading title="Company directory" description="Search manufacturers, exporters, buyers, and other companies in the dataset." action={<details className="add-menu"><summary className="button button-primary">Add company</summary><form action={createCompanyAction} className="add-company-form card">
      <label>Company name<input name="name" required minLength={2} maxLength={200} /></label>
      <label>Country<select name="countryId" required defaultValue=""><option value="" disabled>Select country</option>{countryOptions.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}</select></label>
      <label>City<input name="city" /></label><label>Website<input name="website" type="url" /></label>
      <label>Description<textarea name="description" rows={2} /></label>
      <fieldset><legend>Company roles</legend>{["manufacturer", "exporter", "importer", "buyer", "distributor", "other"].map((item) => <label className="role-check" key={item}><input type="checkbox" name="roles" value={item} /> {item}</label>)}</fieldset>
      <SubmitButton>Add company</SubmitButton>
    </form></details>} />
    <form className="filter-bar">
      <input className="search-input" name="q" placeholder="Search company name…" defaultValue={q} aria-label="Search company name" />
      <select name="country" defaultValue={countryId}><option value="">All countries</option>{countryOptions.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}</select>
      <input name="city" placeholder="City" defaultValue={city} aria-label="Filter by city" />
      <select name="role" defaultValue={role}><option value="">All roles</option>{["manufacturer", "exporter", "importer", "buyer", "distributor", "other"].map((item) => <option key={item} value={item}>{item}</option>)}</select>
      <select name="category" defaultValue={categoryId}><option value="">All product categories</option>{categoryOptions.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
      <button className="button button-primary">Apply filters</button><Link className="button" href="/companies">Reset</Link>
    </form>
    <section className="card">
      {rows.length ? <div className="table-wrap"><table><thead><tr><th>Company</th><th>Roles</th><th>Location</th><th>Dataset</th><th>Added</th></tr></thead><tbody>
        {rows.map((row) => <tr key={row.id}><td><Link href={`/companies/${row.id}`}>{row.name}</Link>{row.verified && <span className="badge">Verified</span>}</td><td>{(roleMap.get(row.id) ?? []).map((item) => <span className="badge" key={item}>{item}</span>)}</td><td>{[row.city, row.country].filter(Boolean).join(", ") || "—"}</td><td>{row.demo && <span className="badge demo">Demo</span>}</td><td>{new Date(row.createdAt).toLocaleDateString()}</td></tr>)}
      </tbody></table></div> : <EmptyState title="No matching companies" description="Try changing your filters or add a company record to the dataset." />}
      <div className="pagination"><span>{formatNumber(total.value)} companies · Page {page} of {totalPages}</span><span className="pagination-links">{page > 1 && <Link className="button button-small" href={`?${new URLSearchParams({ ...Object.fromEntries(currentQuery), page: String(page - 1) })}`}>← Previous</Link>} {page < totalPages && <Link className="button button-small" href={`?${new URLSearchParams({ ...Object.fromEntries(currentQuery), page: String(page + 1) })}`}>Next →</Link>}</span></div>
    </section>
  </>;
}
