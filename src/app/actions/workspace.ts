"use server";

import { and, count, eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { auditLogs, buyerLeadListItems, buyerLeadLists, companyRoles, companies, savedCompanies, savedSearches, shipments } from "@/lib/db/schema";
import { companySchema, leadItemSchema, leadListSchema, normalizeCompanyName } from "@/lib/validation";
import { z } from "zod";

export async function createCompanyAction(formData: FormData) {
  const user = await requireUser();
  const roles = formData.getAll("roles").map(String);
  const parsed = companySchema.safeParse({
    name: formData.get("name"),
    city: formData.get("city") || undefined,
    countryId: formData.get("countryId"),
    website: formData.get("website") || undefined,
    description: formData.get("description") || undefined,
    roles,
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid company details.");
  const db = getDb();
  const inserted = await db.transaction(async (tx) => {
    const [company] = await tx.insert(companies).values({
      name: parsed.data.name,
      normalizedName: normalizeCompanyName(parsed.data.name),
      city: parsed.data.city || null,
      countryId: parsed.data.countryId,
      website: parsed.data.website || null,
      description: parsed.data.description || null,
      companyType: parsed.data.roles[0],
    }).returning({ id: companies.id });
    await tx.insert(companyRoles).values(parsed.data.roles.map((role) => ({
      companyId: company.id,
      role,
    })));
    await tx.insert(auditLogs).values({ userId: user.id, action: "create", entityType: "company", entityId: company.id });
    return company;
  });
  revalidatePath("/companies");
  redirect(`/companies/${inserted.id}`);
}

export async function updateCompanyAction(formData: FormData) {
  const user = await requireUser();
  const companyId = String(formData.get("companyId") ?? "");
  if (!z.string().uuid().safeParse(companyId).success) throw new Error("Invalid company.");
  const roles = formData.getAll("roles").map(String);
  const parsed = companySchema.safeParse({
    name: formData.get("name"),
    city: formData.get("city") || undefined,
    countryId: formData.get("countryId"),
    website: formData.get("website") || undefined,
    description: formData.get("description") || undefined,
    roles,
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid company details.");
  const db = getDb();
  await db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: companies.id }).from(companies).where(eq(companies.id, companyId)).limit(1);
    if (!existing) throw new Error("Company was not found.");
    await tx.update(companies).set({
      name: parsed.data.name, normalizedName: normalizeCompanyName(parsed.data.name),
      city: parsed.data.city || null, countryId: parsed.data.countryId,
      website: parsed.data.website || null, description: parsed.data.description || null,
      companyType: parsed.data.roles[0], updatedAt: new Date(),
    }).where(eq(companies.id, companyId));
    await tx.delete(companyRoles).where(eq(companyRoles.companyId, companyId));
    await tx.insert(companyRoles).values(parsed.data.roles.map((role) => ({ companyId, role })));
    await tx.insert(auditLogs).values({ userId: user.id, action: "update", entityType: "company", entityId: companyId });
  });
  revalidatePath("/companies");
  revalidatePath(`/companies/${companyId}`);
  redirect(`/companies/${companyId}`);
}

export async function deleteCompanyAction(formData: FormData) {
  const user = await requireUser();
  const companyId = String(formData.get("companyId") ?? "");
  if (!z.string().uuid().safeParse(companyId).success) throw new Error("Invalid company.");
  const db = getDb();
  await db.transaction(async (tx) => {
    const [activity] = await tx.select({ value: count() }).from(shipments)
      .where(or(eq(shipments.exporterCompanyId, companyId), eq(shipments.buyerCompanyId, companyId)));
    if (activity.value) throw new Error("Companies with shipment records cannot be deleted.");
    const [company] = await tx.select({ id: companies.id }).from(companies).where(eq(companies.id, companyId)).limit(1);
    if (!company) throw new Error("Company was not found.");
    await tx.insert(auditLogs).values({ userId: user.id, action: "delete", entityType: "company", entityId: companyId });
    await tx.delete(companies).where(eq(companies.id, companyId));
  });
  revalidatePath("/companies");
  redirect("/companies");
}

export async function toggleSavedCompanyAction(formData: FormData) {
  const user = await requireUser();
  const companyId = String(formData.get("companyId") ?? "");
  if (!z.string().uuid().safeParse(companyId).success) throw new Error("Invalid company.");
  const db = getDb();
  const condition = and(eq(savedCompanies.userId, user.id), eq(savedCompanies.companyId, companyId));
  const [saved] = await db.select({ id: savedCompanies.id }).from(savedCompanies).where(condition).limit(1);
  if (saved) await db.delete(savedCompanies).where(eq(savedCompanies.id, saved.id));
  else await db.insert(savedCompanies).values({ userId: user.id, companyId }).onConflictDoNothing();
  revalidatePath("/saved");
  revalidatePath("/buyers");
  revalidatePath("/companies");
}

export async function saveSearchAction(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  const searchType = z.enum(["shipments", "companies", "buyers"]).safeParse(formData.get("searchType"));
  const rawFilters = String(formData.get("filters") ?? "");
  const parsedName = z.string().min(2).max(100).safeParse(name);
  if (!parsedName.success || !searchType.success || rawFilters.length > 5000) throw new Error("Invalid saved search details.");
  let filterObject: unknown;
  try { filterObject = JSON.parse(rawFilters); } catch { throw new Error("Invalid saved search filters."); }
  const filters = z.record(z.string(), z.string()).safeParse(filterObject);
  if (!filters.success) throw new Error("Invalid saved search filters.");
  await getDb().insert(savedSearches).values({
    userId: user.id, name: parsedName.data, searchType: searchType.data, filters: filters.data,
  });
  revalidatePath("/saved");
}

export async function deleteSavedSearchAction(formData: FormData) {
  const user = await requireUser();
  const searchId = String(formData.get("searchId") ?? "");
  if (!z.string().uuid().safeParse(searchId).success) throw new Error("Invalid saved search.");
  await getDb().delete(savedSearches).where(and(eq(savedSearches.id, searchId), eq(savedSearches.userId, user.id)));
  revalidatePath("/saved");
}

export async function createLeadListAction(formData: FormData) {
  const user = await requireUser();
  const parsed = leadListSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid list details.");
  await getDb().insert(buyerLeadLists).values({
    userId: user.id,
    name: parsed.data.name,
    description: parsed.data.description || null,
  });
  revalidatePath("/leads");
}

export async function addLeadItemAction(formData: FormData) {
  const user = await requireUser();
  const parsed = leadItemSchema.safeParse({
    listId: formData.get("listId"),
    companyId: formData.get("companyId"),
  });
  if (!parsed.success) throw new Error("Choose a valid lead list.");
  const db = getDb();
  const [list] = await db.select({ id: buyerLeadLists.id }).from(buyerLeadLists)
    .where(and(eq(buyerLeadLists.id, parsed.data.listId), eq(buyerLeadLists.userId, user.id))).limit(1);
  if (!list) throw new Error("Lead list was not found.");
  await db.insert(buyerLeadListItems).values({ leadListId: parsed.data.listId, companyId: parsed.data.companyId }).onConflictDoNothing();
  revalidatePath("/leads");
}

export async function updateLeadStatusAction(formData: FormData) {
  const user = await requireUser();
  const itemId = String(formData.get("itemId") ?? "");
  if (!z.string().uuid().safeParse(itemId).success) throw new Error("Invalid lead item.");
  const parsedStatus = z.enum(["new", "contacted", "interested", "follow_up", "closed"]).safeParse(formData.get("status"));
  if (!parsedStatus.success) throw new Error("Invalid lead status.");
  const db = getDb();
  const owned = await db.select({ id: buyerLeadListItems.id }).from(buyerLeadListItems)
    .innerJoin(buyerLeadLists, eq(buyerLeadListItems.leadListId, buyerLeadLists.id))
    .where(and(eq(buyerLeadListItems.id, itemId), eq(buyerLeadLists.userId, user.id))).limit(1);
  if (!owned.length) throw new Error("Lead item was not found.");
  await db.update(buyerLeadListItems).set({ status: parsedStatus.data })
    .where(eq(buyerLeadListItems.id, itemId));
  revalidatePath("/leads");
}

export async function deleteLeadListAction(formData: FormData) {
  const user = await requireUser();
  const listId = String(formData.get("listId") ?? "");
  if (!z.string().uuid().safeParse(listId).success) throw new Error("Invalid lead list.");
  await getDb().delete(buyerLeadLists).where(and(eq(buyerLeadLists.id, listId), eq(buyerLeadLists.userId, user.id)));
  revalidatePath("/leads");
}

export async function removeLeadItemAction(formData: FormData) {
  const user = await requireUser();
  const itemId = String(formData.get("itemId") ?? "");
  if (!z.string().uuid().safeParse(itemId).success) throw new Error("Invalid lead item.");
  const db = getDb();
  const [owned] = await db.select({ id: buyerLeadListItems.id }).from(buyerLeadListItems)
    .innerJoin(buyerLeadLists, eq(buyerLeadListItems.leadListId, buyerLeadLists.id))
    .where(and(eq(buyerLeadListItems.id, itemId), eq(buyerLeadLists.userId, user.id))).limit(1);
  if (!owned) throw new Error("Lead item was not found.");
  await db.delete(buyerLeadListItems).where(eq(buyerLeadListItems.id, itemId));
  revalidatePath("/leads");
}

export async function updateLeadNotesAction(formData: FormData) {
  const user = await requireUser();
  const itemId = String(formData.get("itemId") ?? "");
  if (!z.string().uuid().safeParse(itemId).success) throw new Error("Invalid lead item.");
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 1000);
  const db = getDb();
  const [owned] = await db.select({ id: buyerLeadListItems.id }).from(buyerLeadListItems)
    .innerJoin(buyerLeadLists, eq(buyerLeadListItems.leadListId, buyerLeadLists.id))
    .where(and(eq(buyerLeadListItems.id, itemId), eq(buyerLeadLists.userId, user.id))).limit(1);
  if (!owned) throw new Error("Lead item was not found.");
  await db.update(buyerLeadListItems).set({ notes: notes || null }).where(eq(buyerLeadListItems.id, itemId));
  revalidatePath("/leads");
}
