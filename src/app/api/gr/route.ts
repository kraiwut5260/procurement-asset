import { ok, fail, readJson } from "@/lib/api";
import { nextDocNo } from "@/lib/doc-number";
import { writeAudit } from "@/lib/audit";
import { db, hydrateGr, nextId, nowIso, save } from "@/lib/db";

export async function GET() {
  const rows = db()
    .goodsReceivings.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(hydrateGr);
  return ok(rows);
}

type GrBody = {
  po_id: number;
  receiver_user_id: number;
  gr_date?: string;
  remark?: string;
  allow_over_receive?: boolean;
  details: Array<{
    po_detail_id: number;
    received_quantity: number;
    accepted_quantity: number;
    rejected_quantity?: number;
    serial_numbers?: string[];
    fail_reason?: string;
  }>;
};

export async function POST(req: Request) {
  const body = await readJson<GrBody>(req);
  const data = db();

  const po = data.purchaseOrders.find((p) => p.id === body.po_id);
  if (!po) return fail("ไม่พบ PO", 404);
  if (!["APPROVED", "SENT", "PARTIAL"].includes(po.status)) {
    return fail("ตรวจรับได้เฉพาะ PO ที่ APPROVED/SENT/PARTIAL");
  }

  const poDetails = data.purchaseOrderDetails.filter((d) => d.poId === po.id);
  const pr = data.purchaseRequests.find((p) => p.id === po.prId);

  for (const d of body.details) {
    const poDetail = poDetails.find((x) => x.id === d.po_detail_id);
    if (!poDetail) return fail(`ไม่พบรายการ PO detail ${d.po_detail_id}`);

    const remaining = poDetail.quantity - poDetail.receivedQty;
    if (!body.allow_over_receive && d.received_quantity > remaining) {
      return fail(
        `จำนวนตรวจรับสะสมเกินจำนวนสั่งซื้อ (${poDetail.itemName}: คงเหลือรับได้ ${remaining})`
      );
    }

    if (d.serial_numbers?.length) {
      if (d.serial_numbers.length !== d.accepted_quantity) {
        return fail("จำนวน Serial Number ต้องเท่ากับจำนวนที่ยอมรับ");
      }
      const dupInPayload = new Set(d.serial_numbers).size !== d.serial_numbers.length;
      if (dupInPayload) return fail("Serial Number ในรายการซ้ำกัน");

      const existing = data.receivingSerials.filter((s) =>
        d.serial_numbers!.includes(s.serialNo)
      );
      if (existing.length) {
        return fail(`Serial Number ซ้ำในระบบ: ${existing.map((s) => s.serialNo).join(", ")}`);
      }
    }

    if ((d.rejected_quantity ?? 0) > 0 && !d.fail_reason) {
      return fail("รายการที่ไม่ผ่านต้องระบุเหตุผล");
    }
  }

  const grNo = await nextDocNo("GR", pr?.budgetYear || new Date().getFullYear());
  const now = nowIso();

  const gr = {
    id: nextId("goodsReceivings"),
    grNo,
    grDate: body.gr_date ? new Date(body.gr_date).toISOString() : now,
    poId: po.id,
    vendorId: po.vendorId,
    receiverUserId: body.receiver_user_id,
    status: "INSPECTING",
    remark: body.remark ?? null,
    createdAt: now,
    updatedAt: now,
  };
  data.goodsReceivings.push(gr);

  for (const d of body.details) {
    const poDetail = poDetails.find((x) => x.id === d.po_detail_id)!;
    const detailId = nextId("goodsReceivingDetails");
    data.goodsReceivingDetails.push({
      id: detailId,
      grId: gr.id,
      poDetailId: d.po_detail_id,
      itemName: poDetail.itemName,
      orderQuantity: poDetail.quantity,
      receivedQuantity: d.received_quantity,
      acceptedQuantity: d.accepted_quantity,
      rejectedQuantity: d.rejected_quantity ?? 0,
    });

    if (d.serial_numbers?.length) {
      d.serial_numbers.forEach((serialNo, idx) => {
        data.receivingSerials.push({
          id: nextId("receivingSerials"),
          grDetailId: detailId,
          serialNo,
          assetCode: `${grNo.replace("GR-", "AST-")}-${String(idx + 1).padStart(3, "0")}`,
          qrCode: serialNo,
          status: "ACCEPTED",
        });
      });
    }

    poDetail.receivedQty += d.accepted_quantity;

    data.receivingInspections.push({
      id: nextId("receivingInspections"),
      grId: gr.id,
      grDetailId: detailId,
      result: (d.rejected_quantity ?? 0) > 0 ? "FAIL" : "PASS",
      reason:
        (d.rejected_quantity ?? 0) > 0 ? d.fail_reason ?? null : "ตรวจรับผ่าน",
      inspectedAt: now,
    });
  }

  const refreshedDetails = data.purchaseOrderDetails.filter((d) => d.poId === po.id);
  const allDone = refreshedDetails.every((d) => d.receivedQty >= d.quantity);
  const anyReceived = refreshedDetails.some((d) => d.receivedQty > 0);
  po.status = allDone ? "COMPLETED" : anyReceived ? "PARTIAL" : po.status;
  po.updatedAt = now;

  gr.status = allDone
    ? "ACCEPTED"
    : body.details.every((d) => (d.rejected_quantity ?? 0) > 0 && d.accepted_quantity === 0)
      ? "REJECTED"
      : "PARTIAL";
  gr.updatedAt = now;
  save();

  const result = hydrateGr(gr);
  await writeAudit({
    entityType: "GR",
    entityId: gr.id,
    action: "CREATE",
    userId: body.receiver_user_id,
    afterData: result,
  });

  return ok(result, 201);
}
