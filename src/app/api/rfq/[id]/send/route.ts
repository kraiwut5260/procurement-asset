import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { db, hydrateRfq, nowIso, save } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await readJson<{ user_id?: number }>(req).catch(() => ({ user_id: undefined }));
  const data = db();
  const rfq = data.rfqs.find((r) => r.id === Number(id));
  if (!rfq) return fail("ไม่พบ RFQ", 404);
  if (rfq.status !== "DRAFT") return fail("ส่งได้เฉพาะ RFQ สถานะ DRAFT");

  const now = nowIso();
  rfq.status = "SENT";
  rfq.updatedAt = now;
  for (const v of data.rfqVendors.filter((x) => x.rfqId === rfq.id)) {
    v.status = "SENT";
    v.sentAt = now;
  }
  save();

  const updated = hydrateRfq(rfq);
  await writeAudit({
    entityType: "RFQ",
    entityId: rfq.id,
    action: "SEND",
    userId: body.user_id,
  });

  return ok(updated);
}
