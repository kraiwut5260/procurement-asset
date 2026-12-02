"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { formatMoney } from "@/lib/status";
import {
  Button,
  Card,
  Input,
  Label,
  PageHeader,
  Select,
  TextArea,
} from "@/components/ui";

type Master = {
  categories: { id: number; name: string }[];
  types: { id: number; name: string; categoryId: number }[];
  units: { id: number; name: string }[];
  departments: { id: number; name: string }[];
  employees: { id: number; firstName: string; lastName: string; role: string; departmentId: number }[];
  budgets: {
    id: number;
    budgetCode: string;
    budgetName: string;
    allocatedAmount: number;
    usedAmount: number;
    reservedAmount: number;
    departmentId: number;
    fiscalYear: { year: number };
  }[];
};

type Line = {
  asset_category_id: number;
  asset_type_id: number;
  item_name: string;
  specification: string;
  quantity: number;
  unit_id: number;
  estimated_price: number;
};

export default function NewPrPage() {
  const router = useRouter();
  const [master, setMaster] = useState<Master | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [departmentId, setDepartmentId] = useState<number>(0);
  const [userId, setUserId] = useState<number>(0);
  const [budgetId, setBudgetId] = useState<number>(0);
  const [reason, setReason] = useState("");
  const [prDate, setPrDate] = useState(new Date().toISOString().slice(0, 10));
  const [lines, setLines] = useState<Line[]>([
    {
      asset_category_id: 0,
      asset_type_id: 0,
      item_name: "",
      specification: "",
      quantity: 1,
      unit_id: 0,
      estimated_price: 0,
    },
  ]);

  useEffect(() => {
    api<Master>("/api/master").then((m) => {
      setMaster(m);
      const requester = m.employees.find((e) => e.role === "REQUESTER") || m.employees[0];
      if (requester) {
        setUserId(requester.id);
        setDepartmentId(requester.departmentId);
      }
      if (m.budgets[0]) setBudgetId(m.budgets[0].id);
      if (m.categories[0] && m.types[0] && m.units[0]) {
        setLines([
          {
            asset_category_id: m.categories[0].id,
            asset_type_id: m.types.find((t) => t.categoryId === m.categories[0].id)?.id || m.types[0].id,
            item_name: "Desktop Computer",
            specification: "CPU Core i7 RAM 32GB SSD 1TB",
            quantity: 5,
            unit_id: m.units[0].id,
            estimated_price: 30000,
          },
        ]);
      }
    });
  }, []);

  const total = useMemo(
    () => lines.reduce((s, l) => s + l.quantity * l.estimated_price, 0),
    [lines]
  );

  const budget = master?.budgets.find((b) => b.id === budgetId);
  const available = budget
    ? budget.allocatedAmount - budget.usedAmount - budget.reservedAmount
    : 0;

  async function save() {
    setError("");
    setSaving(true);
    try {
      const pr = await api<{ id: number }>("/api/pr", {
        method: "POST",
        body: JSON.stringify({
          department_id: departmentId,
          request_user_id: userId,
          budget_id: budgetId || undefined,
          budget_year: budget?.fiscalYear.year || 2026,
          purchase_reason: reason || "จัดซื้อครุภัณฑ์",
          pr_date: prDate,
          details: lines,
        }),
      });
      router.push(`/pr/${pr.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  if (!master) return <div className="text-sm text-muted">กำลังโหลด...</div>;

  return (
    <div>
      <PageHeader title="สร้าง Purchase Request" description="กรอกข้อมูลขอซื้อครุภัณฑ์" />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-4 lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>วันที่ขอซื้อ</Label>
              <Input type="date" value={prDate} onChange={(e) => setPrDate(e.target.value)} />
            </div>
            <div>
              <Label>หน่วยงาน</Label>
              <Select value={departmentId} onChange={(e) => setDepartmentId(Number(e.target.value))}>
                {master.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>ผู้ขอซื้อ</Label>
              <Select value={userId} onChange={(e) => setUserId(Number(e.target.value))}>
                {master.employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.firstName} {e.lastName} ({e.role})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>งบประมาณ</Label>
              <Select value={budgetId} onChange={(e) => setBudgetId(Number(e.target.value))}>
                {master.budgets.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.budgetCode} — คงเหลือ {formatMoney(b.allocatedAmount - b.usedAmount - b.reservedAmount)}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>เหตุผลในการจัดซื้อ</Label>
            <TextArea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="เช่น จัดซื้อคอมพิวเตอร์สำหรับสำนักงาน"
            />
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-muted">สรุปยอด</div>
          <div className="mt-2 font-display text-3xl font-semibold">{formatMoney(total)}</div>
          <div className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">งบคงเหลือ</span>
              <span>{formatMoney(available)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">หลังขอซื้อ</span>
              <span className={total > available ? "text-danger" : "text-success"}>
                {formatMoney(available - total)}
              </span>
            </div>
          </div>
          {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
          <Button className="mt-4 w-full" onClick={save} disabled={saving}>
            {saving ? "กำลังบันทึก..." : "บันทึกฉบับร่าง"}
          </Button>
        </Card>
      </div>

      <Card className="mt-4 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold">รายการสินค้า</h2>
          <Button
            variant="secondary"
            onClick={() =>
              setLines((prev) => [
                ...prev,
                {
                  asset_category_id: master.categories[0]?.id || 0,
                  asset_type_id: master.types[0]?.id || 0,
                  item_name: "",
                  specification: "",
                  quantity: 1,
                  unit_id: master.units[0]?.id || 0,
                  estimated_price: 0,
                },
              ])
            }
          >
            + เพิ่มรายการ
          </Button>
        </div>

        <div className="space-y-3">
          {lines.map((line, idx) => (
            <div key={idx} className="grid gap-2 rounded-md border border-border p-3 md:grid-cols-6">
              <div className="md:col-span-2">
                <Label>ชื่อสินค้า</Label>
                <Input
                  value={line.item_name}
                  onChange={(e) => {
                    const next = [...lines];
                    next[idx].item_name = e.target.value;
                    setLines(next);
                  }}
                />
              </div>
              <div>
                <Label>ประเภท</Label>
                <Select
                  value={line.asset_category_id}
                  onChange={(e) => {
                    const next = [...lines];
                    next[idx].asset_category_id = Number(e.target.value);
                    const type = master.types.find((t) => t.categoryId === next[idx].asset_category_id);
                    if (type) next[idx].asset_type_id = type.id;
                    setLines(next);
                  }}
                >
                  {master.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>จำนวน</Label>
                <Input
                  type="number"
                  value={line.quantity}
                  onChange={(e) => {
                    const next = [...lines];
                    next[idx].quantity = Number(e.target.value);
                    setLines(next);
                  }}
                />
              </div>
              <div>
                <Label>ราคา/หน่วย</Label>
                <Input
                  type="number"
                  value={line.estimated_price}
                  onChange={(e) => {
                    const next = [...lines];
                    next[idx].estimated_price = Number(e.target.value);
                    setLines(next);
                  }}
                />
              </div>
              <div>
                <Label>รวม</Label>
                <div className="rounded-md border border-border bg-background px-3 py-2 text-sm">
                  {formatMoney(line.quantity * line.estimated_price)}
                </div>
              </div>
              <div className="md:col-span-6">
                <Label>คุณสมบัติ</Label>
                <Input
                  value={line.specification}
                  onChange={(e) => {
                    const next = [...lines];
                    next[idx].specification = e.target.value;
                    setLines(next);
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
