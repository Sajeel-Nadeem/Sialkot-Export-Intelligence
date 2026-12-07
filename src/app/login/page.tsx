import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { SeiLogo } from "@/components/sei-logo";
import { getCurrentUser } from "@/lib/auth";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return <main className="auth-page"><section className="auth-aside"><SeiLogo href="/" /><div><span className="eyebrow">Sialkot Export Intelligence</span><h1>Make trade records easier to explore.</h1><p>Search companies, understand recorded buyer relationships, and build focused export research lists in one workspace.</p></div><small>University prototype · Shipment records are not a complete measure of market demand.</small></section><section className="auth-content"><div className="auth-box"><h2>Welcome back</h2><p>Sign in to your export intelligence workspace.</p><AuthForm mode="login" /></div></section></main>;
}
