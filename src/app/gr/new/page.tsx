"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/client";
import { Button, Card, Input, Label, PageHeader, Select } from "@/components/ui";

type PO = {
  id: number;
  poNo: string;
  status: string;
  vendor: { name: string };
  details: Array<{
    id: number;
    itemName: string;
    quantity: number;
    receivedQty: number;
  }>;
};

type Employee = { id: number; firstName: string; lastName: string; role: string };

function NewGrForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [pos, setPos] = useState<PO[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [poId, setPoId] = useState(Number(search.get("poId") || 0));
  const [receiverId, setReceiverId] = useState(0);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [serials, setSerials] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api<PO[]>("/api/po"), api<{ employees: Employee[] }>("/api/master")]).then(
      ([poList, master]) => {
        const receivable = poList.filter((p) =>
          ["APPROVED", "SENT", "PARTIAL"].includes(p.status)
        );
        setPos(receivable);
        setEmployees(master.employees);
        if (!poId && receivable[0]) setPoId(receivable[0].id);
        const receiver =
          master.employees.find((e) => e.role === "RECEIVER") || master.employees[0];
        if (receiver) setReceiverId(receiver.id);
      }
    );
  }, []);

  const po = pos.find((p) => p.id === poId);

  useEffect(() => {
    if (!po) return;
    const q: Record<number, number> = {};
    const s: Record<number, string> = {};
    po.details.forEach((d, idx) => {
      const remain = Math.max(0, d.quantity - d.receivedQty);
      // default partial receive demo: take up to 3 if remaining >= 3 else remaining
      const defaultQty = remain >= 3 ? 3 : remain;
      q[d.id] = defaultQty;
      if (defaultQty > 0) {
        s[d.id] = Array.from({ length: defaultQty }, (_, i) => `PC2026${String(idx + 1)}${String(i + 1).padStart(3, "0")}`).join(
          ","
        );
      } else {
        s[d.id] = "";
      }
    });
    setQty(q);
    setSerials(s);
  }, [poId, pos]);

  async function save() {
    if (!po) return;
    setSaving(true);
    setError("");
    try {
      const details = po.details
        .filter((d) => (qty[d.id] || 0) > 0)
        .map((d) => {
          const received = qty[d.id] || 0;
          const serial_numbers = (serials[d.id] || "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
          return {
            po_detail_id: d.id,
            received_quantity: received,
            accepted_quantity: received,
            rejected_quantity: 0,
            serial_numbers,
          };
        });

      if (!details.length) throw new Error("ต้องระบุจำนวนตรวจรับอย่างน้อย 1 รายการ");

      await api("/api/gr", {
        method: "POST",
        body: JSON.stringify({
          po_id: po.id,
          receiver_user_id: receiverId,
          details,
        }),
      });
      router.push("/gr");
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="grid gap-3 p-4 md:grid-cols-2">
        <div>
          <Label>ใบสั่งซื้อ (PO)</Label>
          <Select value={poId} onChange={(e) => setPoId(Number(e.target.value))}>
            {pos.length === 0 ? <option value={0}>ไม่มี PO ที่ตรวจรับได้</option> : null}
            {pos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.poNo} — {p.vendor.name} ({p.status})
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>ผู้ตรวจรับ</Label>
          <Select value={receiverId} onChange={(e) => setReceiverId(Number(e.target.value))}>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.firstName} {e.lastName} ({e.role})
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {po ? (
        <Card className="space-y-4 p-4">
          <div className="font-display text-sm font-semibold">รายการตรวจรับ</div>
          {po.details.map((d) => {
            const remain = d.quantity - d.receivedQty;
            return (
              <div key={d.id} className="grid gap-2 rounded-md border border-border p-3 md:grid-cols-3">
                <div className="md:col-span-3">
                  <div className="font-medium">{d.itemName}</div>
                  <div className="text-xs text-muted">
                    สั่ง {d.quantity} · รับแล้ว {d.receivedQty} · คงเหลือ {remain}
                  </div>
                </div>
                <div>
                  <Label>จำนวนที่รับรอบนี้</Label>
                  <Input
                    type="number"
                    min={0}
                    max={remain}
                    value={qty[d.id] || 0}
                    onChange={(e) =>
                      setQty((prev) => ({ ...prev, [d.id]: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Serial Numbers (คั่นด้วยจุลภาค)</Label>
                  <Input
                    value={serials[d.id] || ""}
                    onChange={(e) =>
                      setSerials((prev) => ({ ...prev, [d.id]: e.target.value }))
                    }
                    placeholder="PC20260001,PC20260002"
                  />
                </div>
              </div>
            );
          })}
        </Card>
      ) : null}

      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <Button onClick={save} disabled={saving || !poId}>
        {saving ? "กำลังบันทึก..." : "บันทึกตรวจรับ + ออก Asset Code"}
      </Button>
    </div>
  );
}

export default function NewGrPage() {
  return (
    <div>
      <PageHeader
        title="บันทึกตรวจรับสินค้า"
        description="ตรวจรับบางส่วนได้ และ Serial Number ต้องไม่ซ้ำ"
      />
      <Suspense fallback={<div className="text-sm text-muted">กำลังโหลด...</div>}>
        <NewGrForm />
      </Suspense>
    </div>
  );
}
