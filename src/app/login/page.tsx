import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthShell
      eyebrow="Sialkot Export Intelligence"
      headline="Make trade records easier to explore."
      pitch="Search companies, understand recorded buyer relationships, and build focused export research lists in one workspace."
      footnote="University prototype · Shipment records are not a complete measure of market demand."
      title="Welcome back"
      subtitle="Sign in to your export intelligence workspace."
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
