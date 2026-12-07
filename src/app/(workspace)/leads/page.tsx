import Link from "next/link";
import { ListPlus } from "lucide-react";
import { and, asc, eq } from "drizzle-orm";
import { createLeadListAction, deleteLeadListAction, removeLeadItemAction, updateLeadNotesAction, updateLeadStatusAction } from "@/app/actions/workspace";
import { EmptyState, PageHeading } from "@/components/page-heading";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmButton } from "@/components/confirm-button";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { buyerLeadListItems, buyerLeadLists, companies, countries } from "@/lib/db/schema";

const STATUSES = ["new", "contacted", "interested", "follow_up", "closed"] as const;

export default async function LeadsPage() {
  const user = await requireUser();
  const db = getDb();
  const lists = await db.select().from(buyerLeadLists).where(eq(buyerLeadLists.userId, user.id)).orderBy(asc(buyerLeadLists.name));
  const items = lists.length ? await db.select({
    id: buyerLeadListItems.id, listId: buyerLeadListItems.leadListId, companyId: companies.id,
    companyName: companies.name, city: companies.city, country: countries.name,
    notes: buyerLeadListItems.notes, status: buyerLeadListItems.status,
  }).from(buyerLeadListItems)
    .innerJoin(buyerLeadLists, eq(buyerLeadLists.id, buyerLeadListItems.leadListId))
    .innerJoin(companies, eq(companies.id, buyerLeadListItems.companyId))
    .leftJoin(countries, eq(countries.id, companies.countryId))
    .where(and(eq(buyerLeadLists.userId, user.id))).orderBy(asc(buyerLeadLists.name), asc(companies.name)) : [];
  return <>
    <PageHeading title="Buyer lead lists" description="Organize buyer research into private, actionable lists." />
    <section className="card">
      <div className="card-title"><div><h2>Create a lead list</h2><p>Keep related buyer prospects together.</p></div></div>
      <form action={createLeadListAction} className="form-grid"><label>List name<input name="name" required minLength={2} maxLength={100} placeholder="e.g. Surgical distributors" /></label><label>Description<input name="description" maxLength={1000} placeholder="Optional notes about this research list" /></label><SubmitButton>Create list</SubmitButton></form>
    </section>
    {!lists.length ? <section className="card"><EmptyState icon={ListPlus} title="No lead lists yet" description="Create a list above, then add buyers from the buyer discovery results." /></section> :
      lists.map((list) => <section className="card" key={list.id}>
        <div className="card-title"><div><h2>{list.name}</h2><p>{list.description || "No description"} · {items.filter((item) => item.listId === list.id).length} buyers</p></div><form action={deleteLeadListAction}><input type="hidden" name="listId" value={list.id} /><ConfirmButton className="button button-danger" message="Delete this list and all its lead notes?">Delete list</ConfirmButton></form></div>
        {items.filter((item) => item.listId === list.id).length ? <div className="table-wrap"><table><thead><tr><th>Buyer</th><th>Location</th><th>Status</th><th>Notes</th><th>Actions</th></tr></thead><tbody>
          {items.filter((item) => item.listId === list.id).map((item) => <tr key={item.id}><td><Link href={`/companies/${item.companyId}`}>{item.companyName}</Link></td><td>{[item.city, item.country].filter(Boolean).join(", ") || "—"}</td>
            <td><form action={updateLeadStatusAction} className="inline-form"><input type="hidden" name="itemId" value={item.id} /><select name="status" defaultValue={item.status} aria-label={`Status for ${item.companyName}`}>{STATUSES.map((status) => <option value={status} key={status}>{status.replace("_", " ")}</option>)}</select><button className="button">Update</button></form></td>
            <td><form action={updateLeadNotesAction} className="inline-form"><input type="hidden" name="itemId" value={item.id} /><input name="notes" defaultValue={item.notes ?? ""} placeholder="Add notes" maxLength={1000} aria-label={`Notes for ${item.companyName}`} /><button className="button">Save</button></form></td>
            <td><form action={removeLeadItemAction}><input type="hidden" name="itemId" value={item.id} /><ConfirmButton className="button button-danger" message="Remove this buyer from the lead list?">Remove</ConfirmButton></form></td></tr>)}
        </tbody></table></div> : <EmptyState title="This list is empty" description={<>Add buyers from <Link className="text-link" href="/buyers">Buyer discovery</Link> or company profiles.</>} />}
      </section>)}
  </>;
}
