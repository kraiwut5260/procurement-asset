"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { formatMoney, formatDate } from "@/lib/status";
import { Card, PageHeader, StatusBadge, Table, Th, Td, EmptyState } from "@/components/ui";

type Dash = {
  pendingApproval: number;
  prCount: { status: string; _count: number }[];
  rfqCount: { status: string; _count: number }[];
  poCount: { status: string; _count: number }[];
  grCount: { status: string; _count: number }[];
  budgets: Array<{
    budgetCode: string;
    budgetName: string;
    allocatedAmount: number;
    usedAmount: number;
    reservedAmount: number;
    department: { name: string };
  }>;
  recentPr: Array<{
    id: number;
    prNo: string;
    status: string;
    totalAmount: number;
    prDate: string;
    department: { name: string };
    requestUser: { firstName: string; lastName: string };
  }>;
};

function sumCount(rows: { _count: number }[]) {
  return rows.reduce((s, r) => s + r._count, 0);
}

export default function DashboardPage() {
  const [data, setData] = useState<Dash | null>(null);

  useEffect(() => {
    api<Dash>("/api/dashboard").then(setData).catch(console.error);
  }, []);

  if (!data) {
    return <div className="text-sm text-muted">กำลังโหลด...</div>;
  }

  const cards = [
    { label: "รออนุมัติ PR", value: data.pendingApproval, href: "/approvals" },
    { label: "Purchase Request", value: sumCount(data.prCount), href: "/pr" },
    { label: "RFQ", value: sumCount(data.rfqCount), href: "/rfq" },
    { label: "Purchase Order", value: sumCount(data.poCount), href: "/po" },
    { label: "Goods Receiving", value: sumCount(data.grCount), href: "/gr" },
  ];

  return (
    <div>
      <PageHeader
        title="แดชบอร์ดจัดซื้อครุภัณฑ์"
        description="ติดตามสถานะ PR → Approval → RFQ → PO → GR → Asset → Invoice/Pay"
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.label} href={c.href}>
            <Card className="p-4 transition hover:border-accent">
              <div className="text-xs text-muted">{c.label}</div>
              <div className="mt-2 font-display text-3xl font-semibold text-foreground">
                {c.value}
              </div>
            </Card>
          </Link>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        <Link href="/assets" className="rounded-md border border-border bg-card px-3 py-1.5 hover:border-accent">
          Asset Registration
        </Link>
        <Link href="/invoice" className="rounded-md border border-border bg-card px-3 py-1.5 hover:border-accent">
          Invoice & Payment
        </Link>
        <Link href="/budget" className="rounded-md border border-border bg-card px-3 py-1.5 hover:border-accent">
          Budget
        </Link>
        <Link href="/master" className="rounded-md border border-border bg-card px-3 py-1.5 hover:border-accent">
          Master Data
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
            งบประมาณคงเหลือ
          </div>
          {data.budgets.length === 0 ? (
            <EmptyState text="ยังไม่มีข้อมูลงบประมาณ" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>รหัส</Th>
                  <Th>หน่วยงาน</Th>
                  <Th className="text-right">จัดสรร</Th>
                  <Th className="text-right">คงเหลือ</Th>
                </tr>
              </thead>
              <tbody>
                {data.budgets.map((b) => {
                  const remain = b.allocatedAmount - b.usedAmount - b.reservedAmount;
                  return (
                    <tr key={b.budgetCode}>
                      <Td>
                        <div className="font-medium">{b.budgetCode}</div>
                        <div className="text-xs text-muted">{b.budgetName}</div>
                      </Td>
                      <Td>{b.department.name}</Td>
                      <Td className="text-right">{formatMoney(b.allocatedAmount)}</Td>
                      <Td className="text-right font-medium">{formatMoney(remain)}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>

        <Card>
          <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
            PR ล่าสุด
          </div>
          {data.recentPr.length === 0 ? (
            <EmptyState text="ยังไม่มีใบขอซื้อ" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>เลขที่</Th>
                  <Th>หน่วยงาน</Th>
                  <Th>สถานะ</Th>
                  <Th className="text-right">จำนวนเงิน</Th>
                </tr>
              </thead>
              <tbody>
                {data.recentPr.map((pr) => (
                  <tr key={pr.id}>
                    <Td>
                      <Link href={`/pr/${pr.id}`} className="text-accent hover:underline">
                        {pr.prNo}
                      </Link>
                      <div className="text-xs text-muted">{formatDate(pr.prDate)}</div>
                    </Td>
                    <Td>{pr.department.name}</Td>
                    <Td>
                      <StatusBadge status={pr.status} />
                    </Td>
                    <Td className="text-right">{formatMoney(pr.totalAmount)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
