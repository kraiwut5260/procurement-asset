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
  purchaseReason: string;
};

type Vendor = { id: number; name: string; code: string };

function NewRfqForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [prs, setPrs] = useState<PR[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [prId, setPrId] = useState(Number(search.get("prId") || 0));
  const [dueDate, setDueDate] = useState("");
  const [vendorIds, setVendorIds] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api<PR[]>("/api/pr"), api<{ vendors: Vendor[] }>("/api/master")]).then(
      ([prList, master]) => {
        const approved = prList.filter((p) => p.status === "APPROVED");
        setPrs(approved);
        setVendors(master.vendors);
        setPrId((prev) => prev || approved[0]?.id || 0);
        setVendorIds(master.vendors.slice(0, 2).map((v) => v.id));
      }
    );
  }, []);

  function toggleVendor(id: number) {
    setVendorIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const rfq = await api<{ id: number }>("/api/rfq", {
        method: "POST",
        body: JSON.stringify({
          pr_id: prId,
          due_date: dueDate || undefined,
          vendor_ids: vendorIds,
        }),
      });
      router.push(`/rfq/${rfq.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "สร้างไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  const selectedPr = prs.find((p) => p.id === prId);

  return (
    <Card className="max-w-2xl space-y-4 p-4">
      <div>
        <Label>PR ที่อนุมัติแล้ว</Label>
        <Select value={prId} onChange={(e) => setPrId(Number(e.target.value))}>
          {prs.length === 0 ? <option value={0}>ไม่มี PR ที่อนุมัติ</option> : null}
          {prs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.prNo} — {formatMoney(p.totalAmount)}
            </option>
          ))}
        </Select>
        {selectedPr ? <p className="mt-1 text-xs text-muted">{selectedPr.purchaseReason}</p> : null}
      </div>
      <div>
        <Label>กำหนดตอบกลับ</Label>
        <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>
      <div>
        <Label>ผู้ขายที่ได้รับ RFQ</Label>
        <div className="mt-2 space-y-2">
          {vendors.map((v) => (
            <label key={v.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={vendorIds.includes(v.id)}
                onChange={() => toggleVendor(v.id)}
              />
              <span>
                {v.code} — {v.name}
              </span>
            </label>
          ))}
        </div>
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <Button onClick={save} disabled={saving || !prId || vendorIds.length === 0}>
        {saving ? "กำลังสร้าง..." : "สร้าง RFQ"}
      </Button>
    </Card>
  );
}

export default function NewRfqPage() {
  return (
    <div>
      <PageHeader title="สร้าง RFQ" description="ขอใบเสนอราคาจากผู้ขายที่เลือก" />
      <Suspense fallback={<div className="text-sm text-muted">กำลังโหลด...</div>}>
        <NewRfqForm />
      </Suspense>
    </div>
  );
}
