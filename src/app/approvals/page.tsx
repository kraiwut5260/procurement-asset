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
  TextArea,
} from "@/components/ui";

type Employee = { id: number; firstName: string; lastName: string; role: string };

type Pending = {
  id: number;
  prNo: string;
  prDate: string;
  totalAmount: number;
  purchaseReason: string;
  department: { name: string };
  requestUser: { firstName: string; lastName: string };
};

type Recent = {
  id: number;
  action: string;
  comment: string | null;
  actionAt: string;
  approver: { firstName: string; lastName: string };
  pr: { prNo: string; id: number };
};

export default function ApprovalsPage() {
  const [pending, setPending] = useState<Pending[]>([]);
  const [recent, setRecent] = useState<Recent[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [approverId, setApproverId] = useState(0);
  const [comment, setComment] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const [a, m] = await Promise.all([
      api<{ pending: Pending[]; recent: Recent[] }>("/api/approvals"),
      api<{ employees: Employee[] }>("/api/master"),
    ]);
    setPending(a.pending);
    setRecent(a.recent);
    setEmployees(m.employees);
    const approver = m.employees.find((e) => e.role === "APPROVER") || m.employees[0];
    if (approver) setApproverId(approver.id);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function decide(action: "APPROVED" | "REJECTED") {
    if (!selectedId) return;
    setMsg("");
    try {
      await api(`/api/pr/${selectedId}/approve`, {
        method: "POST",
        body: JSON.stringify({ user_id: approverId, action, comment }),
      });
      setSelectedId(null);
      setComment("");
      setMsg(action === "APPROVED" ? "อนุมัติแล้ว" : "ไม่อนุมัติแล้ว");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "ดำเนินการไม่สำเร็จ");
    }
  }

  const selected = pending.find((p) => p.id === selectedId);

  return (
    <div>
      <PageHeader
        title="Approval Workflow"
        description="เสนอหัวหน้าและผู้มีอำนาจอนุมัติใบขอซื้อ"
      />

      {msg ? <p className="mb-4 text-sm text-accent">{msg}</p> : null}

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <div className="mb-3 font-display text-sm font-semibold">คิวรออนุมัติ</div>
          {pending.length === 0 ? (
            <EmptyState text="ไม่มีรายการรออนุมัติ" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>เลขที่</Th>
                  <Th>หน่วยงาน</Th>
                  <Th className="text-right">ยอด</Th>
                  <Th></Th>
                </tr>
              </thead>
              <tbody>
                {pending.map((pr) => (
                  <tr key={pr.id} className={selectedId === pr.id ? "bg-accent-soft/50" : ""}>
                    <Td>
                      <Link href={`/pr/${pr.id}`} className="text-accent hover:underline">
                        {pr.prNo}
                      </Link>
                      <div className="text-xs text-muted">{formatDate(pr.prDate)}</div>
                      <div className="mt-1 text-xs text-muted">{pr.purchaseReason}</div>
                    </Td>
                    <Td>
                      {pr.department.name}
                      <div className="text-xs text-muted">
                        {pr.requestUser.firstName} {pr.requestUser.lastName}
                      </div>
                    </Td>
                    <Td className="text-right">{formatMoney(pr.totalAmount)}</Td>
                    <Td>
                      <Button variant="secondary" onClick={() => setSelectedId(pr.id)}>
                        เลือก
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card className="space-y-3 p-4">
          <div className="font-display text-sm font-semibold">ดำเนินการอนุมัติ</div>
          <div>
            <Label>ผู้อนุมัติ</Label>
            <Select value={approverId} onChange={(e) => setApproverId(Number(e.target.value))}>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.firstName} {e.lastName} ({e.role})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>PR ที่เลือก</Label>
            <div className="rounded-md border border-border bg-background px-3 py-2 text-sm">
              {selected ? `${selected.prNo} · ${formatMoney(selected.totalAmount)}` : "ยังไม่ได้เลือก"}
            </div>
          </div>
          <div>
            <Label>ความเห็น</Label>
            <TextArea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button className="flex-1" disabled={!selectedId} onClick={() => decide("APPROVED")}>
              อนุมัติ
            </Button>
            <Button
              className="flex-1"
              variant="danger"
              disabled={!selectedId}
              onClick={() => decide("REJECTED")}
            >
              ไม่อนุมัติ
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
          ประวัติอนุมัติล่าสุด
        </div>
        {recent.length === 0 ? (
          <EmptyState text="ยังไม่มีประวัติ" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>เวลา</Th>
                <Th>PR</Th>
                <Th>ผู้อนุมัติ</Th>
                <Th>ผล</Th>
                <Th>หมายเหตุ</Th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <Td>{formatDate(r.actionAt)}</Td>
                  <Td>
                    <Link href={`/pr/${r.pr.id}`} className="text-accent hover:underline">
                      {r.pr.prNo}
                    </Link>
                  </Td>
                  <Td>
                    {r.approver.firstName} {r.approver.lastName}
                  </Td>
                  <Td>
                    <StatusBadge status={r.action} />
                  </Td>
                  <Td>{r.comment || "-"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
