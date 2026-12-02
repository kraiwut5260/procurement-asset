"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { formatDate, formatMoney } from "@/lib/status";
import {
  Button,
  Card,
  Input,
  Label,
  PageHeader,
  Select,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/ui";

type RFQ = {
  id: number;
  rfqNo: string;
  rfqDate: string;
  status: string;
  dueDate: string | null;
  pr: { id: number; prNo: string };
  details: Array<{ id: number; itemName: string; quantity: number; specification: string | null }>;
  vendors: Array<{ vendorId: number; status: string; vendor: { id: number; name: string } }>;
  quotations: Array<{
    id: number;
    quotationNo: string;
    grandTotal: number;
    status: string;
    vendor: { id: number; name: string };
    details: Array<{ itemName: string; unitPrice: number; amount: number }>;
  }>;
};

export default function RfqDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [rfq, setRfq] = useState<RFQ | null>(null);
  const [msg, setMsg] = useState("");
  const [vendorId, setVendorId] = useState(0);
  const [prices, setPrices] = useState<Record<number, number>>({});

  async function load() {
    const list = await api<RFQ[]>("/api/rfq");
    const found = list.find((r) => r.id === Number(params.id));
    if (!found) throw new Error("ไม่พบ RFQ");
    setRfq(found);
    if (found.vendors[0]) setVendorId(found.vendors[0].vendorId);
    const init: Record<number, number> = {};
    found.details.forEach((d) => {
      init[d.id] = 29500;
    });
    setPrices(init);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, [params.id]);

  async function send() {
    if (!rfq) return;
    await api(`/api/rfq/${rfq.id}/send`, { method: "POST", body: "{}" });
    setMsg("ส่ง RFQ ให้ผู้ขายแล้ว");
    await load();
  }

  async function addQuotation() {
    if (!rfq) return;
    setMsg("");
    try {
      await api("/api/quotation", {
        method: "POST",
        body: JSON.stringify({
          rfq_id: rfq.id,
          vendor_id: vendorId,
          details: rfq.details.map((d) => ({
            rfq_detail_id: d.id,
            item_name: d.itemName,
            quantity: d.quantity,
            unit_price: prices[d.id] || 0,
          })),
        }),
      });
      setMsg("บันทึกใบเสนอราคาแล้ว");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    }
  }

  async function selectWinner(quotationId: number) {
    if (!rfq) return;
    await api(`/api/rfq/${rfq.id}/compare`, {
      method: "POST",
      body: JSON.stringify({
        quotation_id: quotationId,
        reason: "ราคาต่ำสุดและคุณสมบัติครบ",
      }),
    });
    setMsg("คัดเลือกผู้ขายแล้ว");
    await load();
  }

  if (!rfq) return <div className="text-sm text-muted">{msg || "กำลังโหลด..."}</div>;

  const ranked = [...rfq.quotations].sort((a, b) => a.grandTotal - b.grandTotal);

  return (
    <div>
      <PageHeader
        title={rfq.rfqNo}
        description={`อ้างอิง ${rfq.pr.prNo}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => router.push("/rfq")}>
              กลับรายการ
            </Button>
            {rfq.status === "DRAFT" ? <Button onClick={send}>ส่ง RFQ</Button> : null}
            {rfq.status === "CLOSED" ? (
              <Button onClick={() => router.push(`/po/new?prId=${rfq.pr.id}`)}>สร้าง PO</Button>
            ) : null}
          </>
        }
      />

      {msg ? <p className="mb-4 text-sm text-accent">{msg}</p> : null}

      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <div className="text-xs text-muted">สถานะ</div>
          <div className="mt-2">
            <StatusBadge status={rfq.status} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">วันที่ / กำหนดตอบ</div>
          <div className="mt-2 text-sm">
            {formatDate(rfq.rfqDate)} / {formatDate(rfq.dueDate)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">ผู้ขายใน RFQ</div>
          <div className="mt-2 text-sm">
            {rfq.vendors.map((v) => v.vendor.name).join(", ")}
          </div>
        </Card>
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
            รายการขอเสนอราคา
          </div>
          <Table>
            <thead>
              <tr>
                <Th>สินค้า</Th>
                <Th>จำนวน</Th>
              </tr>
            </thead>
            <tbody>
              {rfq.details.map((d) => (
                <tr key={d.id}>
                  <Td>
                    <div className="font-medium">{d.itemName}</div>
                    <div className="text-xs text-muted">{d.specification}</div>
                  </Td>
                  <Td>{d.quantity}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>

        {rfq.status === "SENT" ? (
          <Card className="space-y-3 p-4">
            <div className="font-display text-sm font-semibold">รับใบเสนอราคา</div>
            <div>
              <Label>ผู้ขาย</Label>
              <Select value={vendorId} onChange={(e) => setVendorId(Number(e.target.value))}>
                {rfq.vendors.map((v) => (
                  <option key={v.vendorId} value={v.vendorId}>
                    {v.vendor.name}
                  </option>
                ))}
              </Select>
            </div>
            {rfq.details.map((d) => (
              <div key={d.id}>
                <Label>ราคา/หน่วย — {d.itemName}</Label>
                <Input
                  type="number"
                  value={prices[d.id] || 0}
                  onChange={(e) =>
                    setPrices((prev) => ({ ...prev, [d.id]: Number(e.target.value) }))
                  }
                />
              </div>
            ))}
            <Button onClick={addQuotation}>บันทึกใบเสนอราคา</Button>
          </Card>
        ) : (
          <Card className="p-4 text-sm text-muted">
            {rfq.status === "DRAFT"
              ? "ส่ง RFQ ก่อน จึงจะรับใบเสนอราคาได้"
              : "RFQ ปิดแล้ว หรือยังไม่อยู่ในสถานะรับใบเสนอราคา"}
          </Card>
        )}
      </div>

      <Card>
        <div className="border-b border-border px-4 py-3 font-display text-sm font-semibold">
          เปรียบเทียบใบเสนอราคา
        </div>
        {ranked.length === 0 ? (
          <div className="px-4 py-6 text-sm text-muted">ยังไม่มีใบเสนอราคา</div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>อันดับ</Th>
                <Th>เลขที่</Th>
                <Th>ผู้ขาย</Th>
                <Th className="text-right">ยอดรวม (รวม VAT)</Th>
                <Th>สถานะ</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((q, idx) => (
                <tr key={q.id}>
                  <Td>{idx + 1}</Td>
                  <Td>{q.quotationNo}</Td>
                  <Td>{q.vendor.name}</Td>
                  <Td className="text-right font-medium">{formatMoney(q.grandTotal)}</Td>
                  <Td>
                    <StatusBadge status={q.status} />
                  </Td>
                  <Td>
                    {rfq.status !== "CLOSED" && q.status === "RECEIVED" ? (
                      <Button variant="secondary" onClick={() => selectWinner(q.id)}>
                        เลือกผู้ขาย
                      </Button>
                    ) : null}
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
