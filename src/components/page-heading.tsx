import type { ComponentType, ReactNode } from "react";
import { ScanSearch } from "lucide-react";

type IconComponent = ComponentType<{ size?: number; strokeWidth?: number }>;

export function PageHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}

export function EmptyState({ title, description, icon: Icon = ScanSearch, children }: { title: string; description: ReactNode; icon?: IconComponent; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={22} strokeWidth={1.8} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}
