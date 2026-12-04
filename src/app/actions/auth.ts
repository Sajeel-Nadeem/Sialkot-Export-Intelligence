"use server";

import { compare, hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createSession, destroySession } from "@/lib/auth";
import { credentialsSchema, registrationSchema } from "@/lib/validation";

export type AuthState = { error?: string };

function postgresErrorCode(error: unknown) {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") return error.code;
  return undefined;
}

export async function loginAction(_state: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = credentialsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter a valid email address and password." };
  const [user] = await getDb().select().from(users).where(eq(users.email, parsed.data.email.toLowerCase())).limit(1);
  if (!user || !(await compare(parsed.data.password, user.passwordHash))) return { error: "Email or password is incorrect." };
  await createSession(user.id);
  redirect("/dashboard");
}

export async function registerAction(_state: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registrationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return { error: "An account with this email already exists." };
  let userId: string;
  try {
    const [user] = await db.insert(users).values({
      name: parsed.data.name,
      email,
      passwordHash: await hash(parsed.data.password, 12),
    }).returning({ id: users.id });
    if (!user) return { error: "Account creation did not return a user record." };
    userId = user.id;
  } catch (error) {
    const code = postgresErrorCode(error);
    console.error("Account registration database operation failed.", { databaseCode: code ?? "unknown" });
    if (code === "42703" || code === "42P01") {
      return { error: "The database schema is not up to date. Run `npm run db:migrate`, then retry." };
    }
    if (code === "23505") return { error: "An account with this email already exists." };
    return { error: "Account creation failed. Check the database connection and migration status." };
  }
  await createSession(userId);
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
