import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(10).max(128),
});

export const registrationSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(100),
});

export const companySchema = z.object({
  name: z.string().trim().min(2).max(200),
  city: z.string().trim().max(100).optional(),
  countryId: z.string().uuid(),
  website: z.string().url().max(500).or(z.literal("")).optional(),
  description: z.string().trim().max(2000).optional(),
  roles: z.array(z.enum(["manufacturer", "exporter", "importer", "buyer", "distributor", "other"])).min(1),
});

export const leadListSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional(),
});

export const leadItemSchema = z.object({
  listId: z.string().uuid(),
  companyId: z.string().uuid(),
});

export function normalizeCompanyName(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
