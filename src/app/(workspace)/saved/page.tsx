import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { toggleSavedCompanyAction } from "@/app/actions/workspace";
import { deleteSavedSearchAction } from "@/app/actions/workspace";
import { PageHeading } from "@/components/page-heading";
import { ConfirmButton } from "@/components/confirm-button";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { companies, countries, savedCompanies, savedSearches } from "@/lib/db/schema";

export default async function SavedCompaniesPage() {
  const user = await requireUser();
  const saved = await getDb().select({
    id: companies.id, name: companies.name, city: companies.city, country: countries.name, savedAt: savedCompanies.createdAt,
  }).from(savedCompanies).innerJoin(companies, eq(companies.id, savedCompanies.companyId))
    .leftJoin(countries, eq(countries.id, companies.countryId))
    .where(eq(savedCompanies.userId, user.id)).orderBy(asc(companies.name));
  const searches = await getDb().select().from(savedSearches).where(eq(savedSearches.userId, user.id)).orderBy(asc(savedSearches.name));
  return <>
    <PageHeading title="Saved research" description="Companies and filtered searches saved privately to your account." />
    <section className="card" style={{ marginBottom: 14 }}><div className="card-title"><div><h2>Saved searches</h2><p>Reusable database filters</p></div></div>
      {searches.length ? <div className="table-wrap"><table><thead><tr><th>Name</th><th>Type</th><th>Saved</th><th></th></tr></thead><tbody>{searches.map((item) => {
        const query = new URLSearchParams(item.filters);
        const href = item.searchType === "shipments" ? `/shipments?${query}` : item.searchType === "buyers" ? `/buyers?${query}` : `/companies?${query}`;
        return <tr key={item.id}><td><a href={href}>{item.name}</a></td><td>{item.searchType}</td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td><form action={deleteSavedSearchAction}><input type="hidden" name="searchId" value={item.id} /><ConfirmButton className="button button-danger" message="Remove this saved search?">Remove</ConfirmButton></form></td></tr>;
      })}</tbody></table></div> : <p className="form-footnote" style={{ padding: 18 }}>Save a filtered shipment search to quickly revisit it here.</p>}
    </section>
    <section className="card">
      <div className="card-title"><div><h2>Saved companies</h2><p>Your private collection of companies for further export research.</p></div></div>
      {saved.length ? <div className="table-wrap"><table><thead><tr><th>Company</th><th>Location</th><th>Saved</th><th></th></tr></thead><tbody>{saved.map((item) => <tr key={item.id}><td><Link href={`/companies/${item.id}`}>{item.name}</Link></td><td>{[item.city, item.country].filter(Boolean).join(", ") || "—"}</td><td>{new Date(item.savedAt).toLocaleDateString()}</td><td><form action={toggleSavedCompanyAction}><input type="hidden" name="companyId" value={item.id} /><button className="button button-danger">Remove</button></form></td></tr>)}</tbody></table></div> : <div className="empty-state"><div className="empty-icon">☆</div><h3>No saved companies yet</h3><p>Save companies from the directory or buyer discovery page to keep them handy.</p><Link className="button" href="/companies" style={{ marginTop: 14 }}>Browse companies</Link></div>}
    </section>
  </>;
}
