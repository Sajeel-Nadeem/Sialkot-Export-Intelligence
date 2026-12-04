import {
  type AnyPgColumn,
  boolean,
  date,
  decimal,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const companyRoleEnum = pgEnum("company_role", [
  "manufacturer", "exporter", "importer", "buyer", "distributor", "other",
]);
export const userRoleEnum = pgEnum("user_role", ["admin", "analyst"]);
export const importStatusEnum = pgEnum("import_status", ["processing", "completed", "failed"]);
export const stagingStatusEnum = pgEnum("staging_status", ["pending", "valid", "invalid", "imported"]);
export const leadStatusEnum = pgEnum("lead_status", ["new", "contacted", "interested", "follow_up", "closed"]);

export const countries = pgTable("countries", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  iso2: text("iso2").notNull(),
  iso3: text("iso3").notNull(),
  region: text("region"),
  createdAt: createdAt(),
}, (table) => ({
  iso2Unique: uniqueIndex("countries_iso2_unique").on(table.iso2),
  iso3Unique: uniqueIndex("countries_iso3_unique").on(table.iso3),
}));

export const companies = pgTable("companies", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  normalizedName: text("normalized_name").notNull(),
  description: text("description"),
  website: text("website"),
  email: text("email"),
  phone: text("phone"),
  city: text("city"),
  countryId: uuid("country_id").references(() => countries.id, { onDelete: "set null" }),
  address: text("address"),
  companyType: text("company_type").notNull().default("other"),
  isVerified: boolean("is_verified").notNull().default(false),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (table) => ({
  normalizedNameUnique: uniqueIndex("companies_normalized_name_country_unique").on(table.normalizedName, table.countryId),
  nameIndex: index("companies_name_idx").on(table.name),
  cityIndex: index("companies_city_idx").on(table.city),
}));

export const companyRoles = pgTable("company_roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  role: companyRoleEnum("role").notNull(),
  createdAt: createdAt(),
}, (table) => ({
  companyRoleUnique: uniqueIndex("company_roles_company_role_unique").on(table.companyId, table.role),
  roleIndex: index("company_roles_role_idx").on(table.role),
}));

export const productCategories = pgTable("product_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  parentCategoryId: uuid("parent_category_id").references((): AnyPgColumn => productCategories.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const hsCodes = pgTable("hs_codes", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull(),
  categoryId: uuid("category_id").references(() => productCategories.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (table) => ({ codeIndex: index("hs_codes_code_idx").on(table.code) }));

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  categoryId: uuid("category_id").references(() => productCategories.id, { onDelete: "set null" }),
  hsCodeId: uuid("hs_code_id").references(() => hsCodes.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (table) => ({ nameIndex: index("products_name_idx").on(table.name) }));

export const shipmentSources = pgTable("shipment_sources", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  sourceType: text("source_type").notNull(),
  sourceUrl: text("source_url"),
  createdAt: createdAt(),
});

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull().default("analyst"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const importBatches = pgTable("import_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  fileName: text("file_name").notNull(),
  totalRows: integer("total_rows").notNull().default(0),
  successfulRows: integer("successful_rows").notNull().default(0),
  failedRows: integer("failed_rows").notNull().default(0),
  status: importStatusEnum("status").notNull().default("processing"),
  importedBy: uuid("imported_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const importStagingRecords = pgTable("import_staging_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  importBatchId: uuid("import_batch_id").notNull().references(() => importBatches.id, { onDelete: "cascade" }),
  rowNumber: integer("row_number").notNull(),
  rawData: jsonb("raw_data").$type<Record<string, unknown>>().notNull(),
  validationErrors: jsonb("validation_errors").$type<string[]>().notNull().default([]),
  status: stagingStatusEnum("status").notNull().default("pending"),
  createdAt: createdAt(),
}, (table) => ({
  batchRowUnique: uniqueIndex("import_staging_batch_row_unique").on(table.importBatchId, table.rowNumber),
}));

export const shipments = pgTable("shipments", {
  id: uuid("id").defaultRandom().primaryKey(),
  exporterCompanyId: uuid("exporter_company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  buyerCompanyId: uuid("buyer_company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  hsCodeId: uuid("hs_code_id").references(() => hsCodes.id, { onDelete: "set null" }),
  originCountryId: uuid("origin_country_id").notNull().references(() => countries.id, { onDelete: "restrict" }),
  destinationCountryId: uuid("destination_country_id").notNull().references(() => countries.id, { onDelete: "restrict" }),
  shipmentDate: date("shipment_date", { mode: "string" }).notNull(),
  quantity: decimal("quantity", { precision: 18, scale: 3 }).notNull(),
  quantityUnit: text("quantity_unit").notNull(),
  reportedValue: decimal("reported_value", { precision: 18, scale: 2 }).notNull(),
  currency: text("currency").notNull(),
  transportMode: text("transport_mode"),
  sourceId: uuid("source_id").references(() => shipmentSources.id, { onDelete: "set null" }),
  importBatchId: uuid("import_batch_id").references(() => importBatches.id, { onDelete: "set null" }),
  confidenceScore: decimal("confidence_score", { precision: 5, scale: 2 }),
  isDemo: boolean("is_demo").notNull().default(false),
  originalData: jsonb("original_data").$type<Record<string, unknown>>(),
  createdAt: createdAt(),
}, (table) => ({
  dateIndex: index("shipments_date_idx").on(table.shipmentDate),
  exporterIndex: index("shipments_exporter_idx").on(table.exporterCompanyId),
  buyerIndex: index("shipments_buyer_idx").on(table.buyerCompanyId),
  destinationIndex: index("shipments_destination_idx").on(table.destinationCountryId),
  productIndex: index("shipments_product_idx").on(table.productId),
  dedupe: uniqueIndex("shipments_dedupe_unique").on(
    table.exporterCompanyId, table.buyerCompanyId, table.productId, table.shipmentDate, table.reportedValue, table.currency,
  ),
}));

export const savedCompanies = pgTable("saved_companies", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (table) => ({
  savedCompanyUnique: uniqueIndex("saved_companies_user_company_unique").on(table.userId, table.companyId),
}));

export const savedSearches = pgTable("saved_searches", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  searchType: text("search_type").notNull(),
  filters: jsonb("filters").$type<Record<string, string>>().notNull().default({}),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const buyerLeadLists = pgTable("buyer_lead_lists", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const buyerLeadListItems = pgTable("buyer_lead_list_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  leadListId: uuid("lead_list_id").notNull().references(() => buyerLeadLists.id, { onDelete: "cascade" }),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  notes: text("notes"),
  status: leadStatusEnum("status").notNull().default("new"),
  createdAt: createdAt(),
}, (table) => ({
  listCompanyUnique: uniqueIndex("lead_list_items_list_company_unique").on(table.leadListId, table.companyId),
}));

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id"),
  details: jsonb("details").$type<Record<string, unknown>>(),
  createdAt: createdAt(),
});
