import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { db, hydratePayment, nextId, nowIso, save } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await readJson<{
    action: "PROCESSING" | "PAID" | "FAILED";
    note?: string;
    user_id?: number;
  }>(req);

  const data = db();
  const payment = data.payments.find((p) => p.id === Number(id));
  if (!payment) return fail("ไม่พบรายการจ่ายเงิน", 404);

  const allowed: Record<string, string[]> = {
    PENDING: ["PROCESSING", "FAILED"],
    PROCESSING: ["PAID", "FAILED"],
  };
  if (!allowed[payment.status]?.includes(body.action)) {
    return fail(`เปลี่ยนสถานะจาก ${payment.status} เป็น ${body.action} ไม่ได้`);
  }

  const before = payment.status;
  payment.status = body.action;
  data.paymentHistories.push({
    id: nextId("paymentHistories"),
    paymentId: payment.id,
    status: body.action,
    note: body.note || `เปลี่ยนสถานะเป็น ${body.action}`,
    changedAt: nowIso(),
  });

  if (body.action === "PAID") {
    const invoice = data.vendorInvoices.find((i) => i.id === payment.invoiceId);
    if (invoice) invoice.status = "PAID";
  }
  save();

  const updated = hydratePayment(payment);
  await writeAudit({
    entityType: "PAYMENT",
    entityId: payment.id,
    action: body.action,
    userId: body.user_id,
    beforeData: { status: before },
    afterData: { status: updated.status },
  });

  return ok(updated);
}
