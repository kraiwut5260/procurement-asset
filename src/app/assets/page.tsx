"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/ui";

type Asset = {
  id: number;
  serialNo: string;
  assetCode: string | null;
  qrCode: string | null;
  status: string;
  itemName: string;
  grNo: string;
  poNo: string;
  vendorName: string;
  departmentName: string;
};

export default function AssetsPage() {
  const [rows, setRows] = useState<Asset[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [msg, setMsg] = useState("");
  const [handoffJson, setHandoffJson] = useState("");

  async function load() {
    setRows(await api<Asset[]>("/api/assets"));
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  const acceptedIds = useMemo(
    () => rows.filter((r) => r.status === "ACCEPTED").map((r) => r.id),
    [rows]
  );
  const registeredIds = useMemo(
    () => rows.filter((r) => r.status === "REGISTERED").map((r) => r.id),
    [rows]
  );

  function toggle(id: number) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function registerAllAccepted() {
    setMsg("");
    try {
      const res = await api<{ registered: number }>("/api/assets", {
        method: "POST",
        body: JSON.stringify({ serial_ids: acceptedIds }),
      });
      setMsg(`ขึ้นทะเบียน ${res.registered} รายการ (สร้าง Asset Code / QR)`);
      setSelected([]);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "ขึ้นทะเบียนไม่สำเร็จ");
    }
  }

  async function handoff() {
    const ids = selected.length ? selected : registeredIds;
    setMsg("");
    setHandoffJson("");
    try {
      const res = await api<{
        handed_off: number;
        target_system: string;
        payload: unknown;
      }>("/api/assets/handoff", {
        method: "POST",
        body: JSON.stringify({
          asset_ids: ids,
          target_system: "ASSET_MANAGEMENT",
        }),
      });
      setMsg(`ส่งต่อ ${res.handed_off} รายการไปยัง ${res.target_system}`);
      setHandoffJson(JSON.stringify(res.payload, null, 2));
      setSelected([]);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "ส่งต่อไม่สำเร็จ");
    }
  }

  return (
    <div>
      <PageHeader
        title="Asset Registration"
        description="ขึ้นทะเบียนเฉพาะรายการที่ผ่านการตรวจรับ — สร้าง Asset Code / QR แล้วส่งต่อระบบบริหารครุภัณฑ์"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={registerAllAccepted}
              disabled={acceptedIds.length === 0}
            >
              ขึ้นทะเบียนที่ผ่านตรวจรับ ({acceptedIds.length})
            </Button>
            <Button onClick={handoff} disabled={registeredIds.length === 0 && selected.length === 0}>
              ส่งต่อ Asset Management
            </Button>
          </>
        }
      />

      {msg ? <p className="mb-4 text-sm text-accent">{msg}</p> : null}

      <Card className="mb-4">
        {rows.length === 0 ? (
          <EmptyState text="ยังไม่มี Serial จาก GR — ตรวจรับสินค้าก่อน" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th></Th>
                <Th>Asset Code</Th>
                <Th>Serial</Th>
                <Th>รายการ</Th>
                <Th>หน่วยงาน</Th>
                <Th>PO / GR</Th>
                <Th>สถานะ</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <Td>
                    <input
                      type="checkbox"
                      checked={selected.includes(a.id)}
                      onChange={() => toggle(a.id)}
                      disabled={a.status === "HANDED_OFF"}
                    />
                  </Td>
                  <Td>
                    <div className="font-medium">{a.assetCode || "-"}</div>
                    <div className="max-w-[180px] truncate text-xs text-muted">{a.qrCode}</div>
                  </Td>
                  <Td>{a.serialNo}</Td>
                  <Td>{a.itemName}</Td>
                  <Td>{a.departmentName}</Td>
                  <Td>
                    <div className="text-sm">{a.poNo}</div>
                    <div className="text-xs text-muted">{a.grNo}</div>
                  </Td>
                  <Td>
                    <StatusBadge status={a.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {handoffJson ? (
        <Card className="p-4">
          <div className="mb-2 font-display text-sm font-semibold">
            Payload ส่งต่อระบบบริหารครุภัณฑ์
          </div>
          <pre className="overflow-auto rounded-md bg-background p-3 text-xs">{handoffJson}</pre>
        </Card>
      ) : null}
    </div>
  );
}
