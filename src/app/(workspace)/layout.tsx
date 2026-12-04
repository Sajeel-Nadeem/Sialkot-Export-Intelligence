import type { ReactNode } from "react";
import { logoutAction } from "@/app/actions/auth";
import { AppSidebar } from "@/components/app-sidebar";
import { requireUser } from "@/lib/auth";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <div className="app-shell"><AppSidebar userName={user.name} /><div className="workspace"><header className="topbar"><span className="topbar-tag">Sialkot Export Intelligence</span><form action={logoutAction}><button type="submit">Sign out</button></form></header><main className="main-content">{children}</main></div></div>;
}
