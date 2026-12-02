import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { db, getBudget, hydratePr, nextId, nowIso, save } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await readJson<{
    user_id: number;
    action: "APPROVED" | "REJECTED";
    comment?: string;
  }>(req);

  if (!["APPROVED", "REJECTED"].includes(body.action)) {
    return fail("action ต้องเป็น APPROVED หรือ REJECTED");
  }

  const data = db();
  const pr = data.purchaseRequests.find((p) => p.id === Number(id));
  if (!pr) return fail("ไม่พบ PR", 404);
  if (pr.status !== "SUBMITTED") return fail("อนุมัติได้เฉพาะสถานะ SUBMITTED");

  if (pr.budgetId) {
    const budget = getBudget(pr.budgetId);
    if (budget) {
      if (body.action === "REJECTED") {
        budget.reservedAmount = Math.max(0, budget.reservedAmount - pr.totalAmount);
      }
      if (body.action === "APPROVED") {
        budget.reservedAmount = Math.max(0, budget.reservedAmount - pr.totalAmount);
        budget.usedAmount += pr.totalAmount;
      }
    }
  }

  const before = pr.status;
  pr.status = body.action;
  pr.updatedAt = nowIso();
  data.prApprovals.push({
    id: nextId("prApprovals"),
    prId: pr.id,
    approverId: body.user_id,
    level: 2,
    action: body.action,
    comment: body.comment ?? null,
    actionAt: nowIso(),
  });
  save();

  const updated = hydratePr(pr, { approvalsOrder: "asc" });
  await writeAudit({
    entityType: "PR",
    entityId: pr.id,
    action: body.action,
    userId: body.user_id,
    beforeData: { status: before },
    afterData: { status: updated.status, comment: body.comment },
  });

  return ok(updated);
}
