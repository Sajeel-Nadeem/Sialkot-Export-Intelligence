import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { CursorSpotlight } from "@/components/cursor-spotlight";
import { requireUser } from "@/lib/auth";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="app-shell">
      <AppSidebar userName={user.name} />
      <div className="workspace">
        <header className="topbar">
          <span className="topbar-tag">Research workspace</span>
          <div className="topbar-actions">
            <ThemeToggle />
            <form action={logoutAction}><button type="submit" className="signout-button"><LogOut size={14} /><span>Sign out</span></button></form>
          </div>
        </header>
        <main className="main-content">{children}</main>
      </div>
      <CursorSpotlight />
    </div>
  );
}
