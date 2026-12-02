"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { formatDate, formatMoney } from "@/lib/status";
import {
  Button,
  Card,
  EmptyState,
  Label,
  PageHeader,
  Select,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/ui";

type PO = {
  id: number;
  poNo: string;
  status: string;
  grandTotal: number;
  vendor: { name: string };
};

type Invoice = {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  status: string;
  grandTotal: number;
  vendor: { name: string };
  po: { id: number; poNo: string };
  payments: { id: number; status: string }[];
};

export default function InvoicePage() {
  const [rows, setRows] = useState<Invoice[]>([]);
  const [pos, setPos] = useState<PO[]>([]);
  const [poId, setPoId] = useState(0);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const [inv, poList] = await Promise.all([api<Invoice[]>("/api/invoice"), api<PO[]>("/api/po")]);
    setRows(inv);
    const eligible = poList.filter((p) => ["SENT", "PARTIAL", "COMPLETED"].includes(p.status));
    setPos(eligible);
    if (!poId && eligible[0]) setPoId(eligible[0].id);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function createInvoice() {
    setBusy(true);
    setMsg("");
    try {
      const inv = await api<{ id: number; invoiceNo: string }>("/api/invoice", {
        method: "POST",
        body: JSON.stringify({ po_id: poId }),
      });
      setMsg(`สร้าง ${inv.invoiceNo} แล้ว`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "สร้างไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function act(id: number, action: "VERIFIED" | "APPROVED") {
    setMsg("");
    try {
      await api(`/api/invoice/${id}`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      setMsg(action === "VERIFIED" ? "Verify (3-way match) ผ่าน" : "อนุมัติใบแจ้งหนี้แล้ว");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "ดำเนินการไม่สำเร็จ");
    }
  }

  async function createPayment(invoiceId: number) {
    setMsg("");
    try {
      const pay = await api<{ paymentNo: string }>("/api/payment", {
        method: "POST",
        body: JSON.stringify({ invoice_id: invoiceId, method: "TRANSFER" }),
      });
      setMsg(`สร้างรายการจ่าย ${pay.paymentNo}`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "สร้างการจ่ายไม่สำเร็จ");
    }
  }

  return (
    <div>
      <PageHeader
        title="Invoice & Payment"
        description="ตรวจสอบใบแจ้งหนี้ด้วย 3-way match (PO · GR · Invoice) แล้วส่งจ่ายเงิน"
      />

      {msg ? <p className="mb-4 text-sm text-accent">{msg}</p> : null}

      <Card className="mb-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label>สร้างใบแจ้งหนี้จาก PO ที่ตรวจรับแล้ว</Label>
          <Select value={poId} onChange={(e) => setPoId(Number(e.target.value))}>
            {pos.length === 0 ? <option value={0}>ไม่มี PO ที่พร้อมออก Invoice</option> : null}
            {pos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.poNo} · {p.vendor.name} · {formatMoney(p.grandTotal)} ({p.status})
              </option>
            ))}
          </Select>
        </div>
        <Button onClick={createInvoice} disabled={busy || !poId}>
          สร้าง Invoice
        </Button>
      </Card>

      <Card>
        {rows.length === 0 ? (
          <EmptyState text="ยังไม่มีใบแจ้งหนี้" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>เลขที่</Th>
                <Th>PO / ผู้ขาย</Th>
                <Th className="text-right">ยอด</Th>
                <Th>สถานะ</Th>
                <Th>การดำเนินการ</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((inv) => (
                <tr key={inv.id}>
                  <Td>
                    <Link href={`/invoice/${inv.id}`} className="font-medium text-accent hover:underline">
                      {inv.invoiceNo}
                    </Link>
                    <div className="text-xs text-muted">{formatDate(inv.invoiceDate)}</div>
                  </Td>
                  <Td>
                    <Link href={`/po/${inv.po.id}`} className="text-accent hover:underline">
                      {inv.po.poNo}
                    </Link>
                    <div className="text-xs text-muted">{inv.vendor.name}</div>
                  </Td>
                  <Td className="text-right">{formatMoney(inv.grandTotal)}</Td>
                  <Td>
                    <StatusBadge status={inv.status} />
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-2">
                      {inv.status === "DRAFT" ? (
                        <Button variant="secondary" onClick={() => act(inv.id, "VERIFIED")}>
                          Verify
                        </Button>
                      ) : null}
                      {inv.status === "VERIFIED" ? (
                        <Button onClick={() => act(inv.id, "APPROVED")}>อนุมัติ</Button>
                      ) : null}
                      {inv.status === "APPROVED" && inv.payments.length === 0 ? (
                        <Button onClick={() => createPayment(inv.id)}>สร้าง Payment</Button>
                      ) : null}
                      {inv.payments[0] ? (
                        <Link href="/payment" className="text-sm text-accent hover:underline">
                          ดู Payment
                        </Link>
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
