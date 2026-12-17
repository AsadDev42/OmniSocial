import type { ComponentType, SVGProps } from "react";
import {
  IconDashboard,
  IconInbox,
  IconLogout,
  IconOrders,
  IconPayments,
  IconSettings,
} from "./icons";

// Products are managed in the store's own admin panel, so the tool has no
// Products page: the catalogue comes from the connected store (see Settings).
export type PageKey = "dashboard" | "inbox" | "orders" | "payments" | "settings";

export const PAGES: Array<{ key: PageKey; label: string }> = [
  { key: "dashboard", label: "Dashboard" },
  { key: "inbox", label: "Inbox" },
  { key: "orders", label: "Orders" },
  { key: "payments", label: "Payments" },
  { key: "settings", label: "Settings" },
];

const ICONS: Record<PageKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  dashboard: IconDashboard,
  inbox: IconInbox,
  orders: IconOrders,
  payments: IconPayments,
  settings: IconSettings,
};

interface SidebarProps {
  active: PageKey;
  onNavigate: (page: PageKey) => void;
  onLogout?: () => void;
}

export function BrandMark() {
  return (
    <picture className="brand-mark">
      <source media="(prefers-color-scheme: dark)" srcSet={`${import.meta.env.BASE_URL}omnisocial-icon-dark.svg`} />
      <img src={`${import.meta.env.BASE_URL}omnisocial-icon.svg`} width={28} height={28} alt="" />
    </picture>
  );
}

export function Sidebar({ active, onNavigate, onLogout }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand-row">
        <BrandMark />
        <div className="brand">
          WhatsApp Tool
          <small>Store assistant</small>
        </div>
      </div>
      {PAGES.map((page) => {
        const Icon = ICONS[page.key];
        return (
          <button
            key={page.key}
            type="button"
            className={page.key === active ? "nav-item active" : "nav-item"}
            aria-current={page.key === active ? "page" : undefined}
            onClick={() => onNavigate(page.key)}
          >
            <Icon />
            {page.label}
          </button>
        );
      })}
      {onLogout && (
        <button type="button" className="nav-item logout" onClick={onLogout}>
          <IconLogout />
          Log out
        </button>
      )}
    </aside>
  );
}
