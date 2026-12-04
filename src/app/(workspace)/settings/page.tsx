import { PageHeading } from "@/components/page-heading";
import { requireUser } from "@/lib/auth";

export default async function SettingsPage() {
  const user = await requireUser();
  return <>
    <PageHeading title="Settings" description="Your SEI prototype account and workspace details." />
    <section className="card" style={{ maxWidth: 650 }}>
      <div className="card-title"><div><h2>Account</h2><p>Authenticated workspace identity</p></div></div>
      <div className="metric-list"><div className="metric-row"><span>Name</span><strong>{user.name}</strong></div><div className="metric-row"><span>Email</span><strong>{user.email}</strong></div><div className="metric-row"><span>Workspace role</span><strong>{user.role}</strong></div></div>
    </section>
    <div className="notice" style={{ maxWidth: 650, marginTop: 14 }}>This is a university prototype. Shipment records, including demo data, are not a complete or independently verified representation of global trade or total market demand.</div>
  </>;
}
