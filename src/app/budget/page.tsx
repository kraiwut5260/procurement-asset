"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatMoney } from "@/lib/status";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
} from "@/components/ui";

type Budget = {
  id: number;
  budgetCode: string;
  budgetName: string;
  allocatedAmount: number;
  usedAmount: number;
  reservedAmount: number;
  department: { id: number; name: string };
  fiscalYear: { id: number; year: number };
};

type Master = {
  departments: { id: number; name: string }[];
  fiscalYears: { id: number; year: number }[];
};

export default function BudgetPage() {
  const [rows, setRows] = useState<Budget[]>([]);
  const [master, setMaster] = useState<Master | null>(null);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    fiscal_year_id: 0,
    department_id: 0,
    budget_code: "",
    budget_name: "",
    allocated_amount: 100000,
  });

  async function load() {
    const [budgets, m] = await Promise.all([
      api<Budget[]>("/api/master/budget"),
      api<Master>("/api/master"),
    ]);
    setRows(budgets);
    setMaster(m);
    setForm((prev) => ({
      ...prev,
      fiscal_year_id: prev.fiscal_year_id || m.fiscalYears[0]?.id || 0,
      department_id: prev.department_id || m.departments[0]?.id || 0,
    }));
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function create() {
    setMsg("");
    try {
      await api("/api/master/budget", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setMsg("เพิ่มงบประมาณแล้ว");
      setForm((prev) => ({ ...prev, budget_code: "", budget_name: "" }));
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    }
  }

  return (
    <div>
      <PageHeader
        title="Budget Management"
        description="จัดการงบประมาณและติดตามวงเงินคงเหลือก่อนส่งอนุมัติ PR"
      />

      {msg ? <p className="mb-4 text-sm text-accent">{msg}</p> : null}

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-4 lg:col-span-1">
          <div className="font-display text-sm font-semibold">เพิ่มงบประมาณ</div>
          {master ? (
            <>
              <div>
                <Label>ปีงบประมาณ</Label>
                <Select
                  value={form.fiscal_year_id}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fiscal_year_id: Number(e.target.value) }))
                  }
                >
                  {master.fiscalYears.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.year}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>หน่วยงาน</Label>
                <Select
                  value={form.department_id}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, department_id: Number(e.target.value) }))
                  }
                >
                  {master.departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>รหัสงบ</Label>
                <Input
                  value={form.budget_code}
                  onChange={(e) => setForm((p) => ({ ...p, budget_code: e.target.value }))}
                  placeholder="BG-IT-2026-02"
                />
              </div>
              <div>
                <Label>ชื่องบ</Label>
                <Input
                  value={form.budget_name}
                  onChange={(e) => setForm((p) => ({ ...p, budget_name: e.target.value }))}
                />
              </div>
              <div>
                <Label>วงเงินจัดสรร</Label>
                <Input
                  type="number"
                  value={form.allocated_amount}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, allocated_amount: Number(e.target.value) }))
                  }
                />
              </div>
              <Button className="w-full" onClick={create}>
                บันทึก
              </Button>
            </>
          ) : null}
        </Card>

        <Card className="lg:col-span-2">
          <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
            งบประมาณทั้งหมด
          </div>
          {rows.length === 0 ? (
            <EmptyState text="ยังไม่มีงบประมาณ" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>รหัส</Th>
                  <Th>หน่วยงาน</Th>
                  <Th className="text-right">จัดสรร</Th>
                  <Th className="text-right">สำรอง</Th>
                  <Th className="text-right">ใช้แล้ว</Th>
                  <Th className="text-right">คงเหลือ</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => {
                  const remain = b.allocatedAmount - b.usedAmount - b.reservedAmount;
                  return (
                    <tr key={b.id}>
                      <Td>
                        <div className="font-medium">{b.budgetCode}</div>
                        <div className="text-xs text-muted">
                          {b.budgetName} · FY {b.fiscalYear.year}
                        </div>
                      </Td>
                      <Td>{b.department.name}</Td>
                      <Td className="text-right">{formatMoney(b.allocatedAmount)}</Td>
                      <Td className="text-right">{formatMoney(b.reservedAmount)}</Td>
                      <Td className="text-right">{formatMoney(b.usedAmount)}</Td>
                      <Td className="text-right font-medium">{formatMoney(remain)}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
