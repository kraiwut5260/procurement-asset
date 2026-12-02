"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/client";
import { formatMoney } from "@/lib/status";
import { Button, Card, Input, Label, PageHeader, Select } from "@/components/ui";

type PR = {
  id: number;
  prNo: string;
  status: string;
  totalAmount: number;
};

type Quotation = {
  id: number;
  quotationNo: string;
  status: string;
  vendorId: number;
  grandTotal: number;
  vendor: { name: string };
  rfq: { pr: { id: number } };
};

type Vendor = { id: number; name: string };

function NewPoForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [prs, setPrs] = useState<PR[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [prId, setPrId] = useState(Number(search.get("prId") || 0));
  const [quotationId, setQuotationId] = useState(0);
  const [vendorId, setVendorId] = useState(0);
  const [deliveryDate, setDeliveryDate] = useState("2026-12-15");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      api<PR[]>("/api/pr"),
      api<Quotation[]>("/api/quotation"),
      api<{ vendors: Vendor[] }>("/api/master"),
    ]).then(([prList, qtList, master]) => {
      const approved = prList.filter((p) => p.status === "APPROVED");
      setPrs(approved);
      setQuotations(qtList.filter((q) => q.status === "SELECTED"));
      setVendors(master.vendors);
      if (!prId && approved[0]) setPrId(approved[0].id);
      if (master.vendors[0]) setVendorId(master.vendors[0].id);
    });
  }, []);

  useEffect(() => {
    const matched = quotations.find((q) => q.rfq.pr.id === prId);
    if (matched) {
      setQuotationId(matched.id);
      setVendorId(matched.vendorId);
    } else {
      setQuotationId(0);
    }
  }, [prId, quotations]);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const po = await api<{ id: number }>("/api/po", {
        method: "POST",
        body: JSON.stringify({
          pr_id: prId,
          quotation_id: quotationId || undefined,
          vendor_id: vendorId,
          delivery_date: deliveryDate,
        }),
      });
      router.push(`/po/${po.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "สร้างไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-2xl space-y-4 p-4">
      <div>
        <Label>PR ที่อนุมัติแล้ว</Label>
        <Select value={prId} onChange={(e) => setPrId(Number(e.target.value))}>
          {prs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.prNo} — {formatMoney(p.totalAmount)}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label>ใบเสนอราคาที่คัดเลือก (ถ้ามี)</Label>
        <Select value={quotationId} onChange={(e) => setQuotationId(Number(e.target.value))}>
          <option value={0}>— ไม่ใช้ / ใช้ราคาประมาณการจาก PR —</option>
          {quotations
            .filter((q) => q.rfq.pr.id === prId)
            .map((q) => (
              <option key={q.id} value={q.id}>
                {q.quotationNo} · {q.vendor.name} · {formatMoney(q.grandTotal)}
              </option>
            ))}
        </Select>
      </div>
      <div>
        <Label>ผู้ขาย</Label>
        <Select
          value={vendorId}
          onChange={(e) => setVendorId(Number(e.target.value))}
          disabled={!!quotationId}
        >
          {vendors.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label>กำหนดส่งมอบ</Label>
        <Input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <Button onClick={save} disabled={saving || !prId}>
        {saving ? "กำลังสร้าง..." : "สร้าง PO"}
      </Button>
    </Card>
  );
}

export default function NewPoPage() {
  return (
    <div>
      <PageHeader title="สร้าง Purchase Order" description="ออกใบสั่งซื้อจาก PR / Quotation" />
      <Suspense fallback={<div className="text-sm text-muted">กำลังโหลด...</div>}>
        <NewPoForm />
      </Suspense>
    </div>
  );
}
