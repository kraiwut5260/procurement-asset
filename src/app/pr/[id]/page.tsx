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

type PR = {
  id: number;
  prNo: string;
  prDate: string;
  status: string;
  totalAmount: number;
  purchaseReason: string;
  budgetYear: number;
  department: { name: string };
  requestUser: { id: number; firstName: string; lastName: string };
  budget?: {
    budgetCode: string;
    allocatedAmount: number;
    usedAmount: number;
    reservedAmount: number;
  } | null;
  details: Array<{
    id: number;
    itemName: string;
    specification: string | null;
    quantity: number;
    estimatedPrice: number;
    totalPrice: number;
    unit: { name: string };
    assetCategory: { name: string };
  }>;
  approvals: Array<{
    id: number;
    action: string;
    comment: string | null;
    actionAt: string;
    approver: { firstName: string; lastName: string };
  }>;
};

export default function PrDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [pr, setPr] = useState<PR | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const data = await api<PR>(`/api/pr/${params.id}`);
    setPr(data);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, [params.id]);

  async function submit() {
    if (!pr) return;
    setBusy(true);
    setMsg("");
    try {
      await api(`/api/pr/${pr.id}/submit`, {
        method: "POST",
        body: JSON.stringify({ user_id: pr.requestUser.id }),
      });
      await load();
      setMsg("ส่งเสนออนุมัติแล้ว");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "ส่งไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  if (!pr) return <div className="text-sm text-muted">{msg || "กำลังโหลด..."}</div>;

  return (
    <div>
      <PageHeader
        title={pr.prNo}
        description={pr.purchaseReason}
        actions={
          <>
            <Button variant="secondary" onClick={() => router.push("/pr")}>
              กลับรายการ
            </Button>
            {pr.status === "DRAFT" ? (
              <Button onClick={submit} disabled={busy}>
                ส่งอนุมัติ
              </Button>
            ) : null}
            {pr.status === "APPROVED" ? (
              <Button onClick={() => router.push(`/rfq/new?prId=${pr.id}`)}>สร้าง RFQ</Button>
            ) : null}
          </>
        }
      />

      {msg ? <p className="mb-4 text-sm text-accent">{msg}</p> : null}

      <div className="mb-4 grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-muted">สถานะ</div>
          <div className="mt-2">
            <StatusBadge status={pr.status} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">วันที่ขอซื้อ</div>
          <div className="mt-2 font-medium">{formatDate(pr.prDate)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">หน่วยงาน / ผู้ขอ</div>
          <div className="mt-2 font-medium">{pr.department.name}</div>
          <div className="text-sm text-muted">
            {pr.requestUser.firstName} {pr.requestUser.lastName}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">ยอดประมาณการ</div>
          <div className="mt-2 font-display text-xl font-semibold">
            {formatMoney(pr.totalAmount)}
          </div>
        </Card>
      </div>

      <Card className="mb-4">
        <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
          รายการสินค้า
        </div>
        <Table>
          <thead>
            <tr>
              <Th>สินค้า</Th>
              <Th>ประเภท</Th>
              <Th>จำนวน</Th>
              <Th className="text-right">ราคาประมาณ</Th>
              <Th className="text-right">รวม</Th>
            </tr>
          </thead>
          <tbody>
            {pr.details.map((d) => (
              <tr key={d.id}>
                <Td>
                  <div className="font-medium">{d.itemName}</div>
                  <div className="text-xs text-muted">{d.specification}</div>
                </Td>
                <Td>{d.assetCategory.name}</Td>
                <Td>
                  {d.quantity} {d.unit.name}
                </Td>
                <Td className="text-right">{formatMoney(d.estimatedPrice)}</Td>
                <Td className="text-right">{formatMoney(d.totalPrice)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Card>
        <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
          ประวัติอนุมัติ
        </div>
        {pr.approvals.length === 0 ? (
          <div className="px-4 py-6 text-sm text-muted">ยังไม่มีประวัติอนุมัติ</div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>เวลา</Th>
                <Th>ผู้ดำเนินการ</Th>
                <Th>การกระทำ</Th>
                <Th>หมายเหตุ</Th>
              </tr>
            </thead>
            <tbody>
              {pr.approvals.map((a) => (
                <tr key={a.id}>
                  <Td>{formatDate(a.actionAt)}</Td>
                  <Td>
                    {a.approver.firstName} {a.approver.lastName}
                  </Td>
                  <Td>
                    <StatusBadge status={a.action} />
                  </Td>
                  <Td>{a.comment || "-"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
