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

type Payment = {
  id: number;
  paymentNo: string;
  paymentDate: string;
  amount: number;
  method: string | null;
  status: string;
  invoice: {
    invoiceNo: string;
    id: number;
    vendor: { name: string };
    po: { poNo: string };
  };
  history: Array<{ status: string; note: string | null; changedAt: string }>;
};

export default function PaymentPage() {
  const [rows, setRows] = useState<Payment[]>([]);
  const [msg, setMsg] = useState("");

  async function load() {
    setRows(await api<Payment[]>("/api/payment"));
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function act(id: number, action: "PROCESSING" | "PAID" | "FAILED") {
    setMsg("");
    try {
      await api(`/api/payment/${id}`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      setMsg(`อัปเดตเป็น ${action}`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "อัปเดตไม่สำเร็จ");
    }
  }

  return (
    <div>
      <PageHeader
        title="Payment"
        description="ประมวลผลการจ่ายเงินหลังตรวจสอบ PO / GR / Invoice ให้ตรงกัน"
      />
      {msg ? <p className="mb-4 text-sm text-accent">{msg}</p> : null}
      <Card>
        {rows.length === 0 ? (
          <EmptyState text="ยังไม่มีรายการจ่ายเงิน — สร้างจากหน้า Invoice หลังอนุมัติ" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>เลขที่</Th>
                <Th>Invoice / PO</Th>
                <Th>ผู้ขาย</Th>
                <Th className="text-right">ยอด</Th>
                <Th>สถานะ</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <div className="font-medium">{p.paymentNo}</div>
                    <div className="text-xs text-muted">
                      {formatDate(p.paymentDate)} · {p.method || "-"}
                    </div>
                  </Td>
                  <Td>
                    <Link href={`/invoice/${p.invoice.id}`} className="text-accent hover:underline">
                      {p.invoice.invoiceNo}
                    </Link>
                    <div className="text-xs text-muted">{p.invoice.po.poNo}</div>
                  </Td>
                  <Td>{p.invoice.vendor.name}</Td>
                  <Td className="text-right">{formatMoney(p.amount)}</Td>
                  <Td>
                    <StatusBadge status={p.status} />
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-2">
                      {p.status === "PENDING" ? (
                        <Button variant="secondary" onClick={() => act(p.id, "PROCESSING")}>
                          ประมวลผล
                        </Button>
                      ) : null}
                      {p.status === "PROCESSING" ? (
                        <>
                          <Button onClick={() => act(p.id, "PAID")}>จ่ายสำเร็จ</Button>
                          <Button variant="danger" onClick={() => act(p.id, "FAILED")}>
                            ล้มเหลว
                          </Button>
                        </>
                      ) : null}
                    </div>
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
