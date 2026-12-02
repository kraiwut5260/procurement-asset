import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { db, hydrateQuotation, hydrateRfq, nextId, nowIso, save } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const rfqRow = db().rfqs.find((r) => r.id === Number(id));
  if (!rfqRow) return fail("ไม่พบ RFQ", 404);
  const rfq = hydrateRfq(rfqRow);
  const ranked = [...rfq.quotations].sort((a, b) => a.grandTotal - b.grandTotal);
  return ok({ rfq, ranked });
}

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await readJson<{
    quotation_id: number;
    reason?: string;
    user_id?: number;
  }>(req);

  const data = db();
  const rfq = data.rfqs.find((r) => r.id === Number(id));
  if (!rfq) return fail("ไม่พบ RFQ", 404);

  const selected = data.quotations.find((q) => q.id === body.quotation_id && q.rfqId === rfq.id);
  if (!selected) return fail("ใบเสนอราคาไม่อยู่ใน RFQ นี้");

  for (const q of data.quotations.filter((x) => x.rfqId === rfq.id)) {
    q.status = "REJECTED";
  }
  selected.status = "SELECTED";

  data.vendorSelections.push({
    id: nextId("vendorSelections"),
    rfqId: rfq.id,
    quotationId: selected.id,
    vendorId: selected.vendorId,
    reason: body.reason || "ราคาและคุณสมบัติเหมาะสมที่สุด",
    selectedAt: nowIso(),
  });

  data.quotationCompares.push({
    id: nextId("quotationCompares"),
    rfqId: rfq.id,
    quotationId: selected.id,
    scorePrice: 100,
    scoreSpec: 90,
    scoreDelivery: 85,
    totalScore: 95,
    remark: body.reason ?? null,
    comparedAt: nowIso(),
  });

  rfq.status = "CLOSED";
  rfq.updatedAt = nowIso();
  save();

  const result = hydrateQuotation(selected);
  await writeAudit({
    entityType: "VENDOR_SELECTION",
    entityId: selected.id,
    action: "SELECT",
    userId: body.user_id,
    afterData: { quotationId: selected.id, reason: body.reason },
  });

  return ok(result);
}
