"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "แดชบอร์ด" },
  { href: "/master", label: "Master Data" },
  { href: "/budget", label: "Budget" },
  { href: "/pr", label: "Purchase Request" },
  { href: "/approvals", label: "Approval" },
  { href: "/rfq", label: "RFQ / Quotation" },
  { href: "/po", label: "Purchase Order" },
  { href: "/gr", label: "Goods Receiving" },
  { href: "/assets", label: "Asset Registration" },
  { href: "/invoice", label: "Invoice" },
  { href: "/payment", label: "Payment" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-64 shrink-0 flex-col bg-sidebar text-sidebar-text">
      <div className="border-b border-white/10 px-5 py-5">
        <div className="font-display text-lg font-semibold tracking-tight text-white">
          AssetProcure
        </div>
        <p className="mt-1 text-xs text-sidebar-text/70">ระบบจัดซื้อครุภัณฑ์</p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {links.map((link) => {
          const active =
            link.href === "/"
              ? pathname === "/"
              : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-2 text-sm transition ${
                active ? "bg-white/15 text-white" : "hover:bg-white/10"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 px-5 py-4 text-xs text-sidebar-text/60">
        PR → RFQ → PO → GR → Asset → Pay
      </div>
    </aside>
  );
}
