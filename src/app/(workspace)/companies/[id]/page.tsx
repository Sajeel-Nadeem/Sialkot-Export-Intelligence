import { notFound } from "next/navigation";
import { count, desc, eq, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { addLeadItemAction, deleteCompanyAction, toggleSavedCompanyAction, updateCompanyAction } from "@/app/actions/workspace";
import { PageHeading } from "@/components/page-heading";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmButton } from "@/components/confirm-button";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { buyerLeadLists, companies, companyRoles, countries, hsCodes, products, shipments } from "@/lib/db/schema";
import { formatNumber } from "@/lib/utils";
import { z } from "zod";

const ROLE_OPTIONS = ["manufacturer", "exporter", "importer", "buyer", "distributor", "other"] as const;

export default async function CompanyProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const db = getDb();
  const [company] = await db.select({
    id: companies.id, name: companies.name, description: companies.description, city: companies.city,
    country: countries.name, countryId: companies.countryId, address: companies.address, website: companies.website, email: companies.email,
    phone: companies.phone, verified: companies.isVerified, demo: companies.isDemo, createdAt: companies.createdAt,
    companyType: companies.companyType,
  }).from(companies).leftJoin(countries, eq(countries.id, companies.countryId)).where(eq(companies.id, id)).limit(1);
  if (!company) notFound();
  const roles = await db.select({ role: companyRoles.role }).from(companyRoles).where(eq(companyRoles.companyId, id));
  const exporter = alias(companies, "profile_exporter");
  const buyer = alias(companies, "profile_buyer");
  const activity = await db.select({
    id: shipments.id, date: shipments.shipmentDate, product: products.name, code: hsCodes.code,
    exporterName: exporter.name, buyerName: buyer.name, destination: countries.name,
    value: shipments.reportedValue, currency: shipments.currency, demo: shipments.isDemo,
  }).from(shipments)
    .innerJoin(exporter, eq(exporter.id, shipments.exporterCompanyId))
    .innerJoin(buyer, eq(buyer.id, shipments.buyerCompanyId))
    .innerJoin(products, eq(products.id, shipments.productId))
    .leftJoin(hsCodes, eq(hsCodes.id, shipments.hsCodeId))
    .innerJoin(countries, eq(countries.id, shipments.destinationCountryId))
    .where(or(eq(shipments.exporterCompanyId, id), eq(shipments.buyerCompanyId, id)))
    .orderBy(desc(shipments.shipmentDate)).limit(50);
  const [recordCount] = await db.select({ value: count() }).from(shipments)
    .where(or(eq(shipments.exporterCompanyId, id), eq(shipments.buyerCompanyId, id)));
  const [buyerCount] = await db.select({ value: count(sql`distinct ${shipments.buyerCompanyId}`) }).from(shipments).where(eq(shipments.exporterCompanyId, id));
  const [destinationCount] = await db.select({ value: count(sql`distinct ${shipments.destinationCountryId}`) }).from(shipments)
    .where(or(eq(shipments.exporterCompanyId, id), eq(shipments.buyerCompanyId, id)));
  const user = await getCurrentUser();
  const leadLists = user ? await db.select({ id: buyerLeadLists.id, name: buyerLeadLists.name }).from(buyerLeadLists).where(eq(buyerLeadLists.userId, user.id)) : [];
  const countryOptions = await db.select({ id: countries.id, name: countries.name }).from(countries).orderBy(countries.name);
  const roleSet = new Set(roles.map((item) => item.role));
  return <>
    <PageHeading title={company.name} description={[company.city, company.country].filter(Boolean).join(", ") || "Company profile"} action={<>
      <form action={toggleSavedCompanyAction}><input type="hidden" name="companyId" value={company.id} /><button className="button">Save / unsave</button></form>
      <details className="add-menu"><summary className="button">Edit company</summary><form action={updateCompanyAction} className="add-company-form card">
        <input type="hidden" name="companyId" value={company.id} />
        <label>Company name<input name="name" required defaultValue={company.name} /></label>
        <label>Country<select name="countryId" required defaultValue={company.countryId ?? ""}><option value="" disabled>Select country</option>{countryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>City<input name="city" defaultValue={company.city ?? ""} /></label>
        <label>Website<input name="website" type="url" defaultValue={company.website ?? ""} /></label>
        <label>Description<textarea name="description" rows={2} defaultValue={company.description ?? ""} /></label>
        <fieldset><legend>Company roles</legend>{ROLE_OPTIONS.map((item) => <label className="role-check" key={item}><input type="checkbox" name="roles" value={item} defaultChecked={roleSet.has(item)} /> {item}</label>)}</fieldset>
        <SubmitButton>Save changes</SubmitButton>
      </form></details>
      {Number(recordCount.value) === 0 && <form action={deleteCompanyAction}><input type="hidden" name="companyId" value={company.id} /><ConfirmButton className="button button-danger" message="Delete this company? This also removes its saved references." >Delete</ConfirmButton></form>}
    </>} />
    {company.demo && <div className="notice">This company is demonstration data. Its company details and shipment relationships are illustrative, not independently verified.</div>}
    <div className="profile-grid">
      <section className="card"><div className="card-title"><div><h2>Company information</h2><p>Details recorded in this dataset</p></div></div>
        <div className="metric-list">
          <div className="metric-row"><span>Roles</span><strong>{roles.length ? roles.map((item) => item.role).join(", ") : company.companyType}</strong></div>
          <div className="metric-row"><span>Location</span><strong>{[company.address, company.city, company.country].filter(Boolean).join(", ") || "Not recorded"}</strong></div>
          <div className="metric-row"><span>Website</span><strong>{company.website ? <a href={company.website} target="_blank" rel="noreferrer">{company.website}</a> : "Not recorded"}</strong></div>
          <div className="metric-row"><span>Email / phone</span><strong>{[company.email, company.phone].filter(Boolean).join(" · ") || "Not recorded"}</strong></div>
          <div className="metric-row"><span>Description</span><strong>{company.description ?? "Not recorded"}</strong></div>
        </div>
      </section>
      <section className="card"><div className="card-title"><div><h2>Recorded activity</h2><p>Shipment relationships in this dataset</p></div></div><div className="metric-list">
        <div className="metric-row"><span>Shipment records</span><strong>{formatNumber(recordCount.value)}</strong></div>
        <div className="metric-row"><span>Distinct buyers</span><strong>{formatNumber(buyerCount.value)}</strong></div>
        <div className="metric-row"><span>Countries connected</span><strong>{formatNumber(destinationCount.value)}</strong></div>
        <div className="metric-row"><span>Data added</span><strong>{new Date(company.createdAt).toLocaleDateString()}</strong></div>
      </div>
      {leadLists.length > 0 && <form action={addLeadItemAction} style={{ marginTop: 16 }}>
        <input type="hidden" name="companyId" value={company.id} />
        <label style={{ display: "grid", gap: 7, color: "#66736c", fontSize: 11 }}>Add to your buyer lead list
          <select name="listId" required defaultValue=""><option value="" disabled>Select list</option>{leadLists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}</select>
        </label>
        <button className="button" type="submit" style={{ marginTop: 8 }}>Add to list</button>
      </form>}
      </section>
    </div>
    <section className="card" style={{ marginTop: 14 }}><div className="card-title"><div><h2>Shipment history</h2><p>{activity.length} most recent records associated with this company</p></div></div>
      {activity.length ? <div className="table-wrap"><table><thead><tr><th>Date</th><th>Exporter → Buyer</th><th>Product / HS code</th><th>Destination</th><th>Reported value</th></tr></thead><tbody>{activity.map((row) => <tr key={row.id}><td>{row.date}{row.demo && <span className="badge demo">Demo</span>}</td><td>{row.exporterName} → {row.buyerName}</td><td>{row.product}{row.code ? ` · ${row.code}` : ""}</td><td>{row.destination}</td><td>{row.value} {row.currency}</td></tr>)}</tbody></table></div> : <p className="form-footnote" style={{ padding: 18 }}>No shipment history is recorded for this company.</p>}
    </section>
  </>;
}
