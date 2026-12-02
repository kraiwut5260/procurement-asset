import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { db, getBudget, hydratePr, nextId, nowIso, save } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await readJson<{ user_id: number; comment?: string }>(req);
  const data = db();
  const pr = data.purchaseRequests.find((p) => p.id === Number(id));
  if (!pr) return fail("ไม่พบ PR", 404);
  if (pr.status !== "DRAFT") return fail("ส่งอนุมัติได้เฉพาะสถานะ DRAFT");

  if (pr.budgetId) {
    const budget = getBudget(pr.budgetId);
    if (budget) {
      const available = budget.allocatedAmount - budget.usedAmount - budget.reservedAmount;
      if (pr.totalAmount > available) {
        return fail(`งบประมาณไม่พอ (คงเหลือ ${available.toLocaleString("th-TH")} บาท)`);
      }
      budget.reservedAmount += pr.totalAmount;
    }
  }

  const before = pr.status;
  pr.status = "SUBMITTED";
  pr.updatedAt = nowIso();
  data.prApprovals.push({
    id: nextId("prApprovals"),
    prId: pr.id,
    approverId: body.user_id,
    level: 1,
    action: "SUBMITTED",
    comment: body.comment || "ส่งเสนออนุมัติ",
    actionAt: nowIso(),
  });
  save();

  const updated = hydratePr(pr);
  await writeAudit({
    entityType: "PR",
    entityId: pr.id,
    action: "SUBMIT",
    userId: body.user_id,
    beforeData: { status: before },
    afterData: { status: updated.status },
  });

  return ok(updated);
}
