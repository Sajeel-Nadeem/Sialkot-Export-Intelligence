import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return <main className="auth-page"><section className="auth-aside"><Link href="/" className="brand"><span className="brand-mark">SE</span><span><strong>SEI</strong><small>Export Intelligence</small></span></Link><div><span className="eyebrow">Your trade research workspace</span><h1>Explore export activity with more context.</h1><p>Create a free prototype account to save companies, research buyers, and organize lead lists.</p></div><small>All user data is private to your account.</small></section><section className="auth-content"><div className="auth-box"><h2>Create your account</h2><p>Set up access to the Sialkot Export Intelligence workspace.</p><AuthForm mode="register" /></div></section></main>;
}
