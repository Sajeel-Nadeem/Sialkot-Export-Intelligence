import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return <main className="auth-page"><section className="auth-aside"><Link href="/" className="brand"><span className="brand-mark">SE</span><span><strong>SEI</strong><small>Export Intelligence</small></span></Link><div><span className="eyebrow">Sialkot Export Intelligence</span><h1>Make trade records easier to explore.</h1><p>Search companies, understand recorded buyer relationships, and build focused export research lists in one workspace.</p></div><small>University prototype · Shipment records are not a complete measure of market demand.</small></section><section className="auth-content"><div className="auth-box"><h2>Welcome back</h2><p>Sign in to your export intelligence workspace.</p><AuthForm mode="login" /></div></section></main>;
}
