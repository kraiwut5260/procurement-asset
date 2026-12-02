import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { db, hydratePo, nextId, nowIso, save } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await readJson<{
    user_id: number;
    action: "APPROVED" | "REJECTED" | "SENT";
    comment?: string;
  }>(req);

  const data = db();
  const po = data.purchaseOrders.find((p) => p.id === Number(id));
  if (!po) return fail("ไม่พบ PO", 404);

  if (body.action === "APPROVED" && !["DRAFT", "PENDING"].includes(po.status)) {
    return fail("อนุมัติได้เฉพาะ DRAFT/PENDING");
  }
  if (body.action === "SENT" && po.status !== "APPROVED") {
    return fail("ส่งผู้ขายได้เมื่ออนุมัติแล้วเท่านั้น");
  }

  const before = po.status;
  po.status = body.action === "REJECTED" ? "CANCELLED" : body.action;
  po.updatedAt = nowIso();
  data.poApprovals.push({
    id: nextId("poApprovals"),
    poId: po.id,
    approverId: body.user_id,
    level: body.action === "SENT" ? 3 : 2,
    action: body.action,
    comment: body.comment ?? null,
    actionAt: nowIso(),
  });
  save();

  const updated = hydratePo(po);
  await writeAudit({
    entityType: "PO",
    entityId: po.id,
    action: body.action,
    userId: body.user_id,
    beforeData: { status: before },
    afterData: { status: updated.status },
  });

  return ok(updated);
}
