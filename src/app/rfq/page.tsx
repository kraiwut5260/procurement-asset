"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { formatDate, formatMoney } from "@/lib/status";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/ui";

type RFQ = {
  id: number;
  rfqNo: string;
  rfqDate: string;
  status: string;
  dueDate: string | null;
  pr: { prNo: string; id: number };
  vendors: { vendor: { name: string } }[];
  quotations: { id: number; grandTotal: number; status: string; vendor: { name: string } }[];
};

export default function RfqListPage() {
  const [rows, setRows] = useState<RFQ[]>([]);

  useEffect(() => {
    api<RFQ[]>("/api/rfq").then(setRows).catch(console.error);
  }, []);

  return (
    <div>
      <PageHeader
        title="RFQ / Quotation"
        description="ขอใบเสนอราคา เปรียบเทียบ และคัดเลือกผู้ขาย"
        actions={
          <Link href="/rfq/new">
            <Button>+ สร้าง RFQ</Button>
          </Link>
        }
      />

      <Card>
        {rows.length === 0 ? (
          <EmptyState text="ยังไม่มี RFQ" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>เลขที่ RFQ</Th>
                <Th>อ้างอิง PR</Th>
                <Th>ผู้ขาย</Th>
                <Th>ใบเสนอราคา</Th>
                <Th>กำหนดตอบ</Th>
                <Th>สถานะ</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <Td>
                    <Link href={`/rfq/${r.id}`} className="font-medium text-accent hover:underline">
                      {r.rfqNo}
                    </Link>
                    <div className="text-xs text-muted">{formatDate(r.rfqDate)}</div>
                  </Td>
                  <Td>
                    <Link href={`/pr/${r.pr.id}`} className="text-accent hover:underline">
                      {r.pr.prNo}
                    </Link>
                  </Td>
                  <Td>{r.vendors.map((v) => v.vendor.name).join(", ") || "-"}</Td>
                  <Td>
                    {r.quotations.length === 0
                      ? "-"
                      : r.quotations
                          .map((q) => `${q.vendor.name} ${formatMoney(q.grandTotal)}`)
                          .join(" · ")}
                  </Td>
                  <Td>{formatDate(r.dueDate)}</Td>
                  <Td>
                    <StatusBadge status={r.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
