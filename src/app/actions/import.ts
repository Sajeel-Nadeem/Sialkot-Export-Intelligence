"use server";

import { and, eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  companies, countries, hsCodes, importBatches, importStagingRecords, products,
  shipmentSources, shipments,
} from "@/lib/db/schema";
import { isRealDate, parseCsv } from "@/lib/csv";
import { normalizeCompanyName } from "@/lib/validation";

const REQUIRED = ["exporter", "buyer", "product", "shipment_date", "origin_iso2", "destination_iso2", "quantity", "quantity_unit", "reported_value", "currency"];
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_ROWS = 10000;

type ParsedRow = { rowNumber: number; raw: Record<string, string>; errors: string[] };

export async function importCsvAction(formData: FormData) {
  const user = await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_FILE_BYTES) redirect("/import?error=file");
  let parsedRows: string[][];
  try { parsedRows = parseCsv(await file.text()); } catch { redirect("/import?error=csv"); }
  const headers = (parsedRows[0] ?? []).map((value) => value.trim().toLowerCase());
  if (REQUIRED.some((name) => !headers.includes(name))) redirect("/import?error=headers");
  const sourceRows = parsedRows.slice(1);
  if (!sourceRows.length || sourceRows.length > MAX_ROWS) redirect("/import?error=rows");
  const rows: ParsedRow[] = sourceRows.map((values, index) => {
    const raw = Object.fromEntries(headers.map((header, i) => [header, (values[i] ?? "").trim()]));
    const errors: string[] = [];
    for (const header of REQUIRED) if (!raw[header]) errors.push(`Missing ${header}.`);
    if (raw.shipment_date && !isRealDate(raw.shipment_date)) errors.push("shipment_date must be a valid YYYY-MM-DD date.");
    if (raw.quantity && (!/^\d+(\.\d{1,3})?$/.test(raw.quantity) || Number(raw.quantity) < 0)) errors.push("quantity must be a non-negative number with up to 3 decimal places.");
    if (raw.reported_value && (!/^\d+(\.\d{1,2})?$/.test(raw.reported_value) || Number(raw.reported_value) < 0)) errors.push("reported_value must be a non-negative number with up to 2 decimal places.");
    if (raw.currency && !/^[A-Z]{3}$/.test(raw.currency.toUpperCase())) errors.push("currency must be a 3-letter ISO currency code.");
    if (raw.origin_iso2 && !/^[A-Z]{2}$/i.test(raw.origin_iso2)) errors.push("origin_iso2 must be a 2-letter country code.");
    if (raw.destination_iso2 && !/^[A-Z]{2}$/i.test(raw.destination_iso2)) errors.push("destination_iso2 must be a 2-letter country code.");
    return { rowNumber: index + 2, raw, errors };
  });
  const unique = (key: string) => [...new Set(rows.map((row) => row.raw[key]).filter(Boolean))];
  const companyNames = [...new Set(rows.flatMap((row) => [row.raw.exporter, row.raw.buyer]).filter(Boolean).map(normalizeCompanyName))];
  const productNames = unique("product");
  const countryCodes = [...new Set(rows.flatMap((row) => [row.raw.origin_iso2, row.raw.destination_iso2]).filter(Boolean).map((value) => value.toUpperCase()))];
  const codeNames = unique("hs_code");
  const sourceNames = unique("source");
  const db = getDb();
  const [companyRecords, productRecords, countryRecords, hsRecords, sourceRecords] = await Promise.all([
    companyNames.length ? db.select({ id: companies.id, normalizedName: companies.normalizedName }).from(companies).where(inArray(companies.normalizedName, companyNames)) : Promise.resolve([]),
    productNames.length ? db.select({ id: products.id, name: products.name, hsCodeId: products.hsCodeId }).from(products).where(inArray(products.name, productNames)) : Promise.resolve([]),
    countryCodes.length ? db.select({ id: countries.id, iso2: countries.iso2 }).from(countries).where(inArray(countries.iso2, countryCodes)) : Promise.resolve([]),
    codeNames.length ? db.select({ id: hsCodes.id, code: hsCodes.code }).from(hsCodes).where(inArray(hsCodes.code, codeNames)) : Promise.resolve([]),
    sourceNames.length ? db.select({ id: shipmentSources.id, name: shipmentSources.name }).from(shipmentSources).where(inArray(shipmentSources.name, sourceNames)) : Promise.resolve([]),
  ]);
  const companyMap = new Map(companyRecords.map((item) => [item.normalizedName, item.id]));
  const productMap = new Map(productRecords.map((item) => [item.name, item]));
  const countryMap = new Map(countryRecords.map((item) => [item.iso2.toUpperCase(), item.id]));
  const hsMap = new Map(hsRecords.map((item) => [item.code, item.id]));
  const sourceMap = new Map(sourceRecords.map((item) => [item.name, item.id]));
  const valid = rows.map((row) => {
    const exporterId = companyMap.get(normalizeCompanyName(row.raw.exporter));
    const buyerId = companyMap.get(normalizeCompanyName(row.raw.buyer));
    const product = productMap.get(row.raw.product);
    const originId = countryMap.get(row.raw.origin_iso2.toUpperCase());
    const destinationId = countryMap.get(row.raw.destination_iso2.toUpperCase());
    const hsCodeId = row.raw.hs_code ? hsMap.get(row.raw.hs_code) : product?.hsCodeId ?? null;
    const sourceId = row.raw.source ? sourceMap.get(row.raw.source) : null;
    if (!exporterId) row.errors.push(`Exporter company "${row.raw.exporter}" was not found.`);
    if (!buyerId) row.errors.push(`Buyer company "${row.raw.buyer}" was not found.`);
    if (!product) row.errors.push(`Product "${row.raw.product}" was not found.`);
    if (!originId) row.errors.push(`Origin country "${row.raw.origin_iso2}" was not found.`);
    if (!destinationId) row.errors.push(`Destination country "${row.raw.destination_iso2}" was not found.`);
    if (row.raw.hs_code && !hsCodeId) row.errors.push(`HS code "${row.raw.hs_code}" was not found.`);
    if (row.raw.source && !sourceId) row.errors.push(`Data source "${row.raw.source}" was not found.`);
    return { row, values: exporterId && buyerId && product && originId && destinationId ? {
      exporterCompanyId: exporterId, buyerCompanyId: buyerId, productId: product.id,
      hsCodeId: hsCodeId ?? null, originCountryId: originId, destinationCountryId: destinationId,
      shipmentDate: row.raw.shipment_date, quantity: row.raw.quantity, quantityUnit: row.raw.quantity_unit,
      reportedValue: row.raw.reported_value, currency: row.raw.currency.toUpperCase(),
      transportMode: row.raw.transport_mode || null, sourceId: sourceId ?? null,
      originalData: row.raw as Record<string, unknown>, isDemo: row.raw.is_demo?.toLowerCase() === "true",
    } : undefined };
  });
  const totals = await db.transaction(async (tx) => {
    const [batch] = await tx.insert(importBatches).values({
      fileName: file.name.slice(0, 255), totalRows: rows.length, importedBy: user.id, status: "processing",
    }).returning({ id: importBatches.id });
    await tx.insert(importStagingRecords).values(rows.map((row) => ({
      importBatchId: batch.id, rowNumber: row.rowNumber, rawData: row.raw, validationErrors: row.errors,
      status: row.errors.length ? "invalid" as const : "valid" as const,
    })));
    let successfulRows = 0;
    let failedRows = 0;
    for (const item of valid) {
      if (!item.values || item.row.errors.length) {
        failedRows++;
        continue;
      }
      const [inserted] = await tx.insert(shipments).values({ ...item.values, importBatchId: batch.id })
        .onConflictDoNothing().returning({ id: shipments.id });
      if (inserted) {
        successfulRows++;
        await tx.update(importStagingRecords).set({ status: "imported" })
          .where(and(eq(importStagingRecords.importBatchId, batch.id), eq(importStagingRecords.rowNumber, item.row.rowNumber)));
      } else {
        failedRows++;
        await tx.update(importStagingRecords).set({
          status: "invalid", validationErrors: ["Duplicate shipment record; it was not inserted."],
        }).where(and(eq(importStagingRecords.importBatchId, batch.id), eq(importStagingRecords.rowNumber, item.row.rowNumber)));
      }
    }
    await tx.update(importBatches).set({
      successfulRows, failedRows, status: successfulRows ? "completed" : "failed",
    }).where(eq(importBatches.id, batch.id));
    return { id: batch.id, successfulRows, failedRows };
  });
  redirect(`/import?batch=${totals.id}`);
}
