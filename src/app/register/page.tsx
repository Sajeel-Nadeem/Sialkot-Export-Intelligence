import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthShell
      eyebrow="Your trade research workspace"
      headline="Explore export activity with more context."
      pitch="Create a free prototype account to save companies, research buyers, and organize lead lists."
      footnote="All user data is private to your account."
      title="Create your account"
      subtitle="Set up access to the Sialkot Export Intelligence workspace."
    >
      <AuthForm mode="register" />
    </AuthShell>
  );
}
