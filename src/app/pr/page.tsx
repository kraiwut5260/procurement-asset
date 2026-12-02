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

type PR = {
  id: number;
  prNo: string;
  prDate: string;
  status: string;
  totalAmount: number;
  purchaseReason: string;
  department: { name: string };
  requestUser: { firstName: string; lastName: string };
};

export default function PrListPage() {
  const [rows, setRows] = useState<PR[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<PR[]>("/api/pr")
      .then(setRows)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        title="Purchase Request"
        description="ใบขอซื้อครุภัณฑ์ — ตรวจสอบงบประมาณก่อนส่งอนุมัติ"
        actions={
          <Link href="/pr/new">
            <Button>+ สร้าง PR</Button>
          </Link>
        }
      />

      <Card>
        {loading ? (
          <EmptyState text="กำลังโหลด..." />
        ) : rows.length === 0 ? (
          <EmptyState text="ยังไม่มีใบขอซื้อ" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>เลขที่ PR</Th>
                <Th>วันที่</Th>
                <Th>หน่วยงาน</Th>
                <Th>ผู้ขอซื้อ</Th>
                <Th>เหตุผล</Th>
                <Th className="text-right">ยอดประมาณการ</Th>
                <Th>สถานะ</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((pr) => (
                <tr key={pr.id}>
                  <Td>
                    <Link href={`/pr/${pr.id}`} className="font-medium text-accent hover:underline">
                      {pr.prNo}
                    </Link>
                  </Td>
                  <Td>{formatDate(pr.prDate)}</Td>
                  <Td>{pr.department.name}</Td>
                  <Td>
                    {pr.requestUser.firstName} {pr.requestUser.lastName}
                  </Td>
                  <Td className="max-w-[220px] truncate">{pr.purchaseReason}</Td>
                  <Td className="text-right">{formatMoney(pr.totalAmount)}</Td>
                  <Td>
                    <StatusBadge status={pr.status} />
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
