import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { db, hydrateSerialDeep, save } from "@/lib/db";

export async function GET() {
  const serials = db()
    .receivingSerials.filter((s) =>
      ["ACCEPTED", "REGISTERED", "HANDED_OFF"].includes(s.status)
    )
    .sort((a, b) => b.id - a.id)
    .map(hydrateSerialDeep);

  const assets = serials.map((s) => ({
    id: s.id,
    serialNo: s.serialNo,
    assetCode: s.assetCode,
    qrCode: s.qrCode,
    status: s.status,
    itemName: s.grDetail?.itemName,
    grNo: s.grDetail?.gr?.grNo,
    poNo: s.grDetail?.gr?.po?.poNo,
    vendorName: s.grDetail?.gr?.vendor?.name,
    departmentName: s.grDetail?.gr?.po?.pr?.department?.name,
    registered: !!s.assetCode && s.status !== "ACCEPTED",
  }));

  return ok(assets);
}

type RegisterBody = {
  serial_ids?: number[];
  gr_id?: number;
  user_id?: number;
};

export async function POST(req: Request) {
  const body = await readJson<RegisterBody>(req);
  const data = db();

  let serials = data.receivingSerials.filter((s) => {
    if (s.status !== "ACCEPTED") return false;
    if (body.serial_ids?.length && !body.serial_ids.includes(s.id)) return false;
    if (body.gr_id) {
      const detail = data.goodsReceivingDetails.find((d) => d.id === s.grDetailId);
      if (!detail || detail.grId !== body.gr_id) return false;
    }
    return true;
  });

  serials = serials.filter((s) => {
    const detail = data.goodsReceivingDetails.find((d) => d.id === s.grDetailId);
    if (!detail || detail.acceptedQuantity <= 0) return false;
    const inspections = data.receivingInspections.filter((i) => i.grDetailId === detail.id);
    const detailFail = inspections.some((i) => i.result === "FAIL");
    const detailPass = inspections.some((i) => i.result === "PASS");
    if (detailFail && !detailPass) return false;
    return true;
  });

  if (!serials.length) {
    return fail("ไม่มีรายการที่ผ่านการตรวจรับสำหรับขึ้นทะเบียน");
  }

  const updated = serials.map((s) => {
    const deep = hydrateSerialDeep(s);
    const year = deep.grDetail?.gr?.po?.pr?.budgetYear || new Date().getFullYear();
    s.assetCode = s.assetCode || `AST-${year}-${String(s.id).padStart(6, "0")}`;
    s.qrCode = s.qrCode || `QR:${s.assetCode}:${s.serialNo}`;
    s.status = "REGISTERED";
    return { ...s };
  });
  save();

  await writeAudit({
    entityType: "ASSET",
    entityId: updated[0]?.id || 0,
    action: "REGISTER",
    userId: body.user_id,
    afterData: { count: updated.length, ids: updated.map((u) => u.id) },
  });

  return ok({ registered: updated.length, assets: updated });
}
