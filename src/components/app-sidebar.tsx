"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark, Boxes, Building2, ChartNoAxesCombined, CircleHelp,
  Globe2, LayoutDashboard, Network, Search, Settings, Upload, UsersRound,
} from "lucide-react";
import { SeiLogo } from "@/components/sei-logo";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/buyers", label: "Buyer discovery", icon: Search },
  { href: "/shipments", label: "Shipments", icon: Boxes },
  { href: "/markets", label: "Market research", icon: Globe2 },
  { href: "/compare", label: "Company comparison", icon: ChartNoAxesCombined },
  { href: "/network", label: "Trade network", icon: Network },
  { href: "/saved", label: "Saved companies", icon: Bookmark },
  { href: "/leads", label: "Buyer lead lists", icon: UsersRound },
  { href: "/import", label: "Data import", icon: Upload },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppSidebar({ userName }: { userName: string }) {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <SeiLogo />
      <div className="sidebar-label">WORKSPACE</div>
      <nav className="nav-links" aria-label="Main navigation">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
          return <Link className={`nav-link${active ? " active" : ""}`} href={href} key={href} aria-current={active ? "page" : undefined}>
            <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
          </Link>;
        })}
      </nav>
      <div className="sidebar-bottom">
        <div className="help-note"><CircleHelp size={17} /><span>Trade records are not a complete measure of market demand.</span></div>
        <div className="user-chip"><span className="avatar">{userName.slice(0, 1).toUpperCase()}</span><span className="user-name">{userName}</span></div>
      </div>
    </aside>
  );
}
