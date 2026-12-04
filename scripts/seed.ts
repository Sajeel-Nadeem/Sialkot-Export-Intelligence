import "dotenv/config";
import { hash } from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/lib/db";
import {
  companies, companyRoles, countries, hsCodes, productCategories, products,
  shipmentSources, shipments, users,
} from "../src/lib/db/schema";
import { normalizeCompanyName } from "../src/lib/validation";

async function seed() {
  const db = getDb();
  await db.transaction(async (tx) => {
    const countryInputs = [
      { name: "Pakistan", iso2: "PK", iso3: "PAK", region: "South Asia" },
      { name: "United States", iso2: "US", iso3: "USA", region: "North America" },
      { name: "Germany", iso2: "DE", iso3: "DEU", region: "Europe" },
      { name: "United Kingdom", iso2: "GB", iso3: "GBR", region: "Europe" },
      { name: "Spain", iso2: "ES", iso3: "ESP", region: "Europe" },
      { name: "United Arab Emirates", iso2: "AE", iso3: "ARE", region: "Middle East" },
    ];
    const countryRows = await tx.insert(countries).values(countryInputs)
      .onConflictDoUpdate({ target: countries.iso2, set: { name: countries.name, region: countries.region } }).returning();
    const countryByCode = new Map(countryRows.map((row) => [row.iso2, row.id]));

    const categoryInputs = [
      { name: "Sports goods", slug: "sports-goods", description: "Sports equipment and accessories" },
      { name: "Surgical instruments", slug: "surgical-instruments", description: "Medical and surgical instruments" },
      { name: "Leather products", slug: "leather-products", description: "Leather goods and accessories" },
    ];
    const categoryRows = await tx.insert(productCategories).values(categoryInputs)
      .onConflictDoUpdate({ target: productCategories.slug, set: { name: productCategories.name, description: productCategories.description } }).returning();
    const categoryBySlug = new Map(categoryRows.map((row) => [row.slug, row.id]));

    const hsInputs = [
      { code: "950662", description: "Inflatable balls", categoryId: categoryBySlug.get("sports-goods")! },
      { code: "901890", description: "Other instruments and appliances used in medical sciences", categoryId: categoryBySlug.get("surgical-instruments")! },
      { code: "420321", description: "Sports gloves of leather or composition leather", categoryId: categoryBySlug.get("leather-products")! },
    ];
    const hsRows = await tx.insert(hsCodes).values(hsInputs)
      .onConflictDoUpdate({ target: hsCodes.code, set: { description: hsCodes.description, categoryId: hsCodes.categoryId } }).returning();
    const hsByCode = new Map(hsRows.map((row) => [row.code, row.id]));

    const companyInputs = [
      { key: "asif-sports", name: "Asif Sports Works", country: "PK", city: "Sialkot", type: "manufacturer", roles: ["manufacturer", "exporter"] as const },
      { key: "chenab-surgical", name: "Chenab Surgical Instruments", country: "PK", city: "Sialkot", type: "manufacturer", roles: ["manufacturer", "exporter"] as const },
      { key: "sialkot-leather", name: "Sialkot Leather Crafts", country: "PK", city: "Sialkot", type: "manufacturer", roles: ["manufacturer", "exporter"] as const },
      { key: "global-sport", name: "Global Sport Supply", country: "US", city: "Chicago", type: "buyer", roles: ["buyer", "importer", "distributor"] as const },
      { key: "northstar", name: "Northstar Sports Trading", country: "DE", city: "Hamburg", type: "buyer", roles: ["buyer", "importer"] as const },
      { key: "medline", name: "Medline Surgical Partners", country: "GB", city: "Manchester", type: "buyer", roles: ["buyer", "importer", "distributor"] as const },
      { key: "iberia", name: "Iberia Sporting Goods", country: "ES", city: "Valencia", type: "buyer", roles: ["buyer", "importer"] as const },
    ];
    const companyByKey = new Map<string, string>();
    for (const input of companyInputs) {
      const countryId = countryByCode.get(input.country);
      if (!countryId) throw new Error(`Missing seeded country ${input.country}.`);
      const [company] = await tx.insert(companies).values({
        name: input.name, normalizedName: normalizeCompanyName(input.name), countryId, city: input.city,
        companyType: input.type, isDemo: true, description: "Illustrative demonstration company record for the SEI university prototype.",
      }).onConflictDoUpdate({
        target: [companies.normalizedName, companies.countryId],
        set: { name: input.name, city: input.city, companyType: input.type, isDemo: true, updatedAt: new Date() },
      }).returning({ id: companies.id });
      companyByKey.set(input.key, company.id);
      await tx.insert(companyRoles).values(input.roles.map((role) => ({ companyId: company.id, role }))).onConflictDoNothing();
    }

    const productInputs = [
      { name: "Association footballs", category: "sports-goods", code: "950662", description: "Illustrative finished sports ball product." },
      { name: "Surgical scissors", category: "surgical-instruments", code: "901890", description: "Illustrative stainless-steel surgical instrument." },
      { name: "Leather sports gloves", category: "leather-products", code: "420321", description: "Illustrative sports gloves made from leather." },
    ];
    const productByName = new Map<string, string>();
    for (const input of productInputs) {
      const [found] = await tx.select({ id: products.id }).from(products).where(and(
        eq(products.name, input.name), eq(products.categoryId, categoryBySlug.get(input.category)!),
      )).limit(1);
      if (found) productByName.set(input.name, found.id);
      else {
        const [created] = await tx.insert(products).values({
          name: input.name, description: input.description,
          categoryId: categoryBySlug.get(input.category), hsCodeId: hsByCode.get(input.code),
        }).returning({ id: products.id });
        productByName.set(input.name, created.id);
      }
    }

    const [source] = await tx.insert(shipmentSources).values({
      name: "SEI Demonstration Dataset", description: "Synthetic records included to demonstrate SEI features.",
      sourceType: "demonstration",
    }).onConflictDoUpdate({ target: shipmentSources.name, set: { description: "Synthetic records included to demonstrate SEI features." } }).returning({ id: shipmentSources.id });

    const samples = [
      ["asif-sports", "global-sport", "Association footballs", "2025-01-18", "US", "USD", "1200.000", "84000.00"],
      ["asif-sports", "northstar", "Association footballs", "2025-02-11", "DE", "EUR", "680.000", "42160.00"],
      ["asif-sports", "iberia", "Leather sports gloves", "2025-03-05", "ES", "EUR", "420.000", "16800.00"],
      ["chenab-surgical", "medline", "Surgical scissors", "2025-01-27", "GB", "GBP", "350.000", "22750.00"],
      ["chenab-surgical", "medline", "Surgical scissors", "2025-04-14", "GB", "GBP", "275.000", "17875.00"],
      ["sialkot-leather", "global-sport", "Leather sports gloves", "2025-02-22", "US", "USD", "900.000", "31500.00"],
      ["asif-sports", "global-sport", "Association footballs", "2025-05-09", "US", "USD", "1450.000", "101500.00"],
      ["sialkot-leather", "northstar", "Leather sports gloves", "2025-06-02", "DE", "EUR", "560.000", "22400.00"],
    ] as const;
    for (const [exporterKey, buyerKey, productName, shipmentDate, destinationCode, currency, quantity, value] of samples) {
      const exporterCompanyId = companyByKey.get(exporterKey)!;
      const buyerCompanyId = companyByKey.get(buyerKey)!;
      const productId = productByName.get(productName)!;
      const destinationCountryId = countryByCode.get(destinationCode)!;
      const hsCodeId = hsByCode.get(productInputs.find((item) => item.name === productName)!.code)!;
      await tx.insert(shipments).values({
        exporterCompanyId, buyerCompanyId, productId, hsCodeId,
        originCountryId: countryByCode.get("PK")!, destinationCountryId, shipmentDate,
        quantity, quantityUnit: "pieces", reportedValue: value, currency,
        transportMode: "Sea", sourceId: source.id, confidenceScore: "75.00",
        isDemo: true, originalData: { dataset: "SEI synthetic university demonstration" },
      }).onConflictDoNothing();
    }

    const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    if (adminEmail && adminPassword) {
      if (adminPassword.length < 10) throw new Error("SEED_ADMIN_PASSWORD must be at least 10 characters.");
      const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, adminEmail)).limit(1);
      if (!existing) await tx.insert(users).values({
        name: "SEI Demo Administrator", email: adminEmail,
        passwordHash: await hash(adminPassword, 12), role: "admin",
      });
    }
  });
  console.log("Seed complete. All inserted shipment and company records are marked as demonstration data.");
}

seed().catch((error: unknown) => {
  console.error("Seed failed:", error instanceof Error ? error.message : "Unknown database error.");
  process.exitCode = 1;
}).finally(async () => {
  await closeDb();
});
