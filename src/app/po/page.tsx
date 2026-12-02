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

type PO = {
  id: number;
  poNo: string;
  poDate: string;
  status: string;
  grandTotal: number;
  deliveryDate: string | null;
  vendor: { name: string };
  pr: { prNo: string; id: number };
};

export default function PoListPage() {
  const [rows, setRows] = useState<PO[]>([]);

  useEffect(() => {
    api<PO[]>("/api/po").then(setRows).catch(console.error);
  }, []);

  return (
    <div>
      <PageHeader
        title="Purchase Order"
        description="ใบสั่งซื้อสินค้า — อ้างอิง PR ที่อนุมัติแล้ว"
        actions={
          <Link href="/po/new">
            <Button>+ สร้าง PO</Button>
          </Link>
        }
      />
      <Card>
        {rows.length === 0 ? (
          <EmptyState text="ยังไม่มีใบสั่งซื้อ" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>เลขที่ PO</Th>
                <Th>PR</Th>
                <Th>ผู้ขาย</Th>
                <Th>กำหนดส่ง</Th>
                <Th className="text-right">ยอดรวม</Th>
                <Th>สถานะ</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((po) => (
                <tr key={po.id}>
                  <Td>
                    <Link href={`/po/${po.id}`} className="font-medium text-accent hover:underline">
                      {po.poNo}
                    </Link>
                    <div className="text-xs text-muted">{formatDate(po.poDate)}</div>
                  </Td>
                  <Td>
                    <Link href={`/pr/${po.pr.id}`} className="text-accent hover:underline">
                      {po.pr.prNo}
                    </Link>
                  </Td>
                  <Td>{po.vendor.name}</Td>
                  <Td>{formatDate(po.deliveryDate)}</Td>
                  <Td className="text-right">{formatMoney(po.grandTotal)}</Td>
                  <Td>
                    <StatusBadge status={po.status} />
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
