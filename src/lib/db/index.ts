import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

let client: ReturnType<typeof postgres> | undefined;

export function getDb() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("Set DATABASE_URL or POSTGRES_URL in .env to your PostgreSQL connection string.");
  client ??= postgres(url, { max: 5, idle_timeout: 20, connect_timeout: 10, prepare: false, ssl: "require" });
  return drizzle(client, { schema });
}

export async function closeDb() {
  if (client) {
    await client.end({ timeout: 5 });
    client = undefined;
  }
}
