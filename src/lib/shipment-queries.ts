import { and, count, desc, eq, gte, ilike, lte, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/lib/db";
import { companies, countries, hsCodes, products, shipmentSources, shipments } from "@/lib/db/schema";
import { z } from "zod";

export type ShipmentFilters = {
  exporter?: string;
  buyer?: string;
  product?: string;
  hsCode?: string;
  origin?: string;
  destination?: string;
  from?: string;
  to?: string;
  currency?: string;
  source?: string;
};

function validDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value ? value : undefined;
}

export function sanitizeShipmentFilters(input: URLSearchParams | Record<string, unknown>): ShipmentFilters {
  const get = (key: string) => input instanceof URLSearchParams ? input.get(key) ?? undefined : input[key];
  const clean = (key: string, max = 120) => {
    const value = get(key);
    return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined;
  };
  const uuid = (key: string) => {
    const value = clean(key);
    return value && z.string().uuid().safeParse(value).success ? value : undefined;
  };
  const from = validDate(clean("from"));
  const to = validDate(clean("to"));
  return {
    exporter: clean("exporter"), buyer: clean("buyer"), product: clean("product"), hsCode: clean("hsCode"),
    origin: uuid("origin"), destination: uuid("destination"),
    from: from && to && from > to ? undefined : from,
    to: from && to && from > to ? undefined : to,
    currency: clean("currency", 3)?.toUpperCase(), source: uuid("source"),
  };
}

export function shipmentConditions(filters: ShipmentFilters) {
  const exporter = alias(companies, "filter_exporter");
  const buyer = alias(companies, "filter_buyer");
  const clauses: (SQL | undefined)[] = [
    filters.exporter ? ilike(exporter.name, `%${filters.exporter}%`) : undefined,
    filters.buyer ? ilike(buyer.name, `%${filters.buyer}%`) : undefined,
    filters.product ? ilike(products.name, `%${filters.product}%`) : undefined,
    filters.hsCode ? ilike(hsCodes.code, `%${filters.hsCode}%`) : undefined,
    filters.origin ? eq(shipments.originCountryId, filters.origin) : undefined,
    filters.destination ? eq(shipments.destinationCountryId, filters.destination) : undefined,
    filters.from ? gte(shipments.shipmentDate, filters.from) : undefined,
    filters.to ? lte(shipments.shipmentDate, filters.to) : undefined,
    filters.currency ? eq(shipments.currency, filters.currency) : undefined,
    filters.source ? eq(shipments.sourceId, filters.source) : undefined,
  ];
  return { where: and(...clauses), exporter, buyer };
}

export async function queryShipments(filters: ShipmentFilters, limit: number, offset = 0) {
  const db = getDb();
  const { where, exporter, buyer } = shipmentConditions(filters);
  const destination = alias(countries, "destination_country");
  return db.select({
    id: shipments.id, date: shipments.shipmentDate, exporter: exporter.name, exporterId: exporter.id,
    buyer: buyer.name, buyerId: buyer.id, product: products.name, code: hsCodes.code,
    origin: countries.name, destination: destination.name, quantity: shipments.quantity,
    unit: shipments.quantityUnit, value: shipments.reportedValue, currency: shipments.currency,
    source: shipmentSources.name, demo: shipments.isDemo,
  }).from(shipments)
    .innerJoin(exporter, eq(exporter.id, shipments.exporterCompanyId))
    .innerJoin(buyer, eq(buyer.id, shipments.buyerCompanyId))
    .innerJoin(products, eq(products.id, shipments.productId))
    .leftJoin(hsCodes, eq(hsCodes.id, shipments.hsCodeId))
    .innerJoin(countries, eq(countries.id, shipments.originCountryId))
    .innerJoin(destination, eq(destination.id, shipments.destinationCountryId))
    .leftJoin(shipmentSources, eq(shipmentSources.id, shipments.sourceId))
    .where(where).orderBy(desc(shipments.shipmentDate)).limit(limit).offset(offset);
}

export async function countShipments(filters: ShipmentFilters) {
  const db = getDb();
  const { where, exporter, buyer } = shipmentConditions(filters);
  return db.select({ value: count() }).from(shipments)
    .innerJoin(exporter, eq(exporter.id, shipments.exporterCompanyId))
    .innerJoin(buyer, eq(buyer.id, shipments.buyerCompanyId))
    .innerJoin(products, eq(products.id, shipments.productId))
    .leftJoin(hsCodes, eq(hsCodes.id, shipments.hsCodeId))
    .leftJoin(shipmentSources, eq(shipmentSources.id, shipments.sourceId))
    .where(where);
}
