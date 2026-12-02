"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { formatDate, formatMoney } from "@/lib/status";
import {
  Button,
  Card,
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
  subTotal: number;
  vatAmount: number;
  grandTotal: number;
  deliveryDate: string | null;
  vendor: { name: string };
  pr: { id: number; prNo: string };
  details: Array<{
    id: number;
    itemName: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    receivedQty: number;
  }>;
};

type Master = {
  employees: { id: number; role: string; firstName: string }[];
};

export default function PoDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [po, setPo] = useState<PO | null>(null);
  const [approverId, setApproverId] = useState(0);
  const [msg, setMsg] = useState("");

  async function load() {
    const [list, master] = await Promise.all([
      api<PO[]>("/api/po"),
      api<Master>("/api/master"),
    ]);
    const found = list.find((p) => p.id === Number(params.id));
    if (!found) throw new Error("ไม่พบ PO");
    setPo(found);
    const approver = master.employees.find((e) => e.role === "APPROVER") || master.employees[0];
    if (approver) setApproverId(approver.id);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, [params.id]);

  async function act(action: "APPROVED" | "SENT") {
    if (!po) return;
    await api(`/api/po/${po.id}/approve`, {
      method: "POST",
      body: JSON.stringify({ user_id: approverId, action }),
    });
    setMsg(action === "APPROVED" ? "อนุมัติ PO แล้ว" : "ส่ง PO ให้ผู้ขายแล้ว");
    await load();
  }

  if (!po) return <div className="text-sm text-muted">{msg || "กำลังโหลด..."}</div>;

  return (
    <div>
      <PageHeader
        title={po.poNo}
        description={`อ้างอิง ${po.pr.prNo} · ${po.vendor.name}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => router.push("/po")}>
              กลับรายการ
            </Button>
            {po.status === "DRAFT" ? (
              <Button onClick={() => act("APPROVED")}>อนุมัติ PO</Button>
            ) : null}
            {po.status === "APPROVED" ? (
              <Button onClick={() => act("SENT")}>ส่งผู้ขาย</Button>
            ) : null}
            {["APPROVED", "SENT", "PARTIAL"].includes(po.status) ? (
              <Button onClick={() => router.push(`/gr/new?poId=${po.id}`)}>ตรวจรับสินค้า</Button>
            ) : null}
          </>
        }
      />

      {msg ? <p className="mb-4 text-sm text-accent">{msg}</p> : null}

      <div className="mb-4 grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-muted">สถานะ</div>
          <div className="mt-2">
            <StatusBadge status={po.status} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">วันที่สั่งซื้อ</div>
          <div className="mt-2 font-medium">{formatDate(po.poDate)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">กำหนดส่งมอบ</div>
          <div className="mt-2 font-medium">{formatDate(po.deliveryDate)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">ยอดรวมสุทธิ</div>
          <div className="mt-2 font-display text-xl font-semibold">
            {formatMoney(po.grandTotal)}
          </div>
        </Card>
      </div>

      <Card>
        <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
          รายละเอียด PO
        </div>
        <Table>
          <thead>
            <tr>
              <Th>สินค้า</Th>
              <Th>จำนวนสั่ง</Th>
              <Th>รับแล้ว</Th>
              <Th className="text-right">ราคา/หน่วย</Th>
              <Th className="text-right">จำนวนเงิน</Th>
            </tr>
          </thead>
          <tbody>
            {po.details.map((d) => (
              <tr key={d.id}>
                <Td>{d.itemName}</Td>
                <Td>{d.quantity}</Td>
                <Td>{d.receivedQty}</Td>
                <Td className="text-right">{formatMoney(d.unitPrice)}</Td>
                <Td className="text-right">{formatMoney(d.amount)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="space-y-1 border-t border-border px-4 py-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Sub Total</span>
            <span>{formatMoney(po.subTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">VAT</span>
            <span>{formatMoney(po.vatAmount)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Grand Total</span>
            <span>{formatMoney(po.grandTotal)}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
