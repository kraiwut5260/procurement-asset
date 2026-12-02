"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { formatDate } from "@/lib/status";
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

type GR = {
  id: number;
  grNo: string;
  grDate: string;
  status: string;
  po: { poNo: string; id: number };
  vendor: { name: string };
  receiver: { firstName: string; lastName: string };
  details: Array<{ acceptedQuantity: number; receivedQuantity: number }>;
};

export default function GrListPage() {
  const [rows, setRows] = useState<GR[]>([]);

  useEffect(() => {
    api<GR[]>("/api/gr").then(setRows).catch(console.error);
  }, []);

  return (
    <div>
      <PageHeader
        title="Goods Receiving"
        description="ตรวจรับจำนวนและคุณภาพครุภัณฑ์ พร้อม Serial / Asset Code"
        actions={
          <Link href="/gr/new">
            <Button>+ บันทึกตรวจรับ</Button>
          </Link>
        }
      />
      <Card>
        {rows.length === 0 ? (
          <EmptyState text="ยังไม่มีใบตรวจรับ" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>เลขที่ GR</Th>
                <Th>PO</Th>
                <Th>ผู้ขาย</Th>
                <Th>ผู้ตรวจรับ</Th>
                <Th>รับ/ยอมรับ</Th>
                <Th>สถานะ</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((gr) => {
                const received = gr.details.reduce((s, d) => s + d.receivedQuantity, 0);
                const accepted = gr.details.reduce((s, d) => s + d.acceptedQuantity, 0);
                return (
                  <tr key={gr.id}>
                    <Td>
                      <div className="font-medium">{gr.grNo}</div>
                      <div className="text-xs text-muted">{formatDate(gr.grDate)}</div>
                    </Td>
                    <Td>
                      <Link href={`/po/${gr.po.id}`} className="text-accent hover:underline">
                        {gr.po.poNo}
                      </Link>
                    </Td>
                    <Td>{gr.vendor.name}</Td>
                    <Td>
                      {gr.receiver.firstName} {gr.receiver.lastName}
                    </Td>
                    <Td>
                      {received} / {accepted}
                    </Td>
                    <Td>
                      <StatusBadge status={gr.status} />
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
