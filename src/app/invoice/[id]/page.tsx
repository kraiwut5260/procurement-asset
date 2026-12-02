"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { formatDate, formatMoney } from "@/lib/status";
import { Button, Card, PageHeader, StatusBadge, Table, Td, Th } from "@/components/ui";

type InvoiceDetail = {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  status: string;
  subTotal: number;
  vatAmount: number;
  grandTotal: number;
  vendor: { name: string };
  details: Array<{ itemName: string; quantity: number; unitPrice: number; amount: number }>;
  threeWayMatch: {
    matched: boolean;
    issues: string[];
    poNo: string;
    poTotal: number;
    invoiceTotal: number;
  };
  po: { id: number; poNo: string };
};

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [inv, setInv] = useState<InvoiceDetail | null>(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const data = await api<InvoiceDetail>(`/api/invoice/${params.id}`);
    setInv(data);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, [params.id]);

  if (!inv) return <div className="text-sm text-muted">{msg || "กำลังโหลด..."}</div>;

  return (
    <div>
      <PageHeader
        title={inv.invoiceNo}
        description={`${inv.vendor.name} · อ้างอิง ${inv.po.poNo}`}
        actions={
          <Button variant="secondary" onClick={() => router.push("/invoice")}>
            กลับรายการ
          </Button>
        }
      />

      <div className="mb-4 grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-muted">สถานะ</div>
          <div className="mt-2">
            <StatusBadge status={inv.status} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">วันที่</div>
          <div className="mt-2 font-medium">{formatDate(inv.invoiceDate)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">ยอด Invoice</div>
          <div className="mt-2 font-display text-xl font-semibold">
            {formatMoney(inv.grandTotal)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">3-way match</div>
          <div className={`mt-2 font-medium ${inv.threeWayMatch.matched ? "text-success" : "text-danger"}`}>
            {inv.threeWayMatch.matched ? "MATCHED" : "NOT MATCHED"}
          </div>
        </Card>
      </div>

      {!inv.threeWayMatch.matched ? (
        <Card className="mb-4 border-danger/40 p-4 text-sm text-danger">
          {inv.threeWayMatch.issues.join(" · ")}
        </Card>
      ) : null}

      <Card className="mb-4">
        <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
          รายละเอียดใบแจ้งหนี้ (คำนวณจากจำนวนที่ตรวจรับผ่าน)
        </div>
        <Table>
          <thead>
            <tr>
              <Th>สินค้า</Th>
              <Th>จำนวน</Th>
              <Th className="text-right">ราคา/หน่วย</Th>
              <Th className="text-right">จำนวนเงิน</Th>
            </tr>
          </thead>
          <tbody>
            {inv.details.map((d, i) => (
              <tr key={i}>
                <Td>{d.itemName}</Td>
                <Td>{d.quantity}</Td>
                <Td className="text-right">{formatMoney(d.unitPrice)}</Td>
                <Td className="text-right">{formatMoney(d.amount)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="space-y-1 border-t border-border px-4 py-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Sub Total</span>
            <span>{formatMoney(inv.subTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">VAT</span>
            <span>{formatMoney(inv.vatAmount)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Grand Total</span>
            <span>{formatMoney(inv.grandTotal)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>PO Total</span>
            <span>{formatMoney(inv.threeWayMatch.poTotal)}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
