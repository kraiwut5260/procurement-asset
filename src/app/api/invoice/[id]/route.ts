import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { db, hydrateInvoice, save } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const inv = db().vendorInvoices.find((i) => i.id === Number(id));
  if (!inv) return fail("ไม่พบใบแจ้งหนี้", 404);
  const invoice = hydrateInvoice(inv);
  const match = buildThreeWayMatch(invoice);
  return ok({ ...invoice, threeWayMatch: match });
}

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await readJson<{
    action: "VERIFIED" | "APPROVED";
    user_id?: number;
  }>(req);

  const data = db();
  const invoice = data.vendorInvoices.find((i) => i.id === Number(id));
  if (!invoice) return fail("ไม่พบใบแจ้งหนี้", 404);

  const hydrated = hydrateInvoice(invoice);

  if (body.action === "VERIFIED") {
    if (invoice.status !== "DRAFT") return fail("Verify ได้เฉพาะ DRAFT");
    const match = buildThreeWayMatch(hydrated);
    if (!match.matched) {
      return fail(`3-way match ไม่ผ่าน: ${match.issues.join("; ")}`);
    }
  }

  if (body.action === "APPROVED" && invoice.status !== "VERIFIED") {
    return fail("อนุมัติได้เมื่อ Verify แล้วเท่านั้น");
  }

  const before = invoice.status;
  invoice.status = body.action;
  save();

  const updated = hydrateInvoice(invoice);
  await writeAudit({
    entityType: "INVOICE",
    entityId: invoice.id,
    action: body.action,
    userId: body.user_id,
    beforeData: { status: before },
    afterData: { status: updated.status },
  });

  return ok(updated);
}

function buildThreeWayMatch(invoice: {
  grandTotal: number;
  details: Array<{ poDetailId: number | null; quantity: number; amount: number }>;
  po: {
    poNo: string;
    grandTotal: number;
    details: Array<{ id: number; quantity: number; unitPrice: number }>;
    goodsReceivings: Array<{
      status: string;
      details: Array<{ poDetailId: number; acceptedQuantity: number }>;
    }>;
  } | null;
}) {
  const issues: string[] = [];
  if (!invoice.po) {
    return { matched: false, issues: ["ไม่พบ PO"], poNo: "", poTotal: 0, invoiceTotal: invoice.grandTotal };
  }

  const accepted = new Map<number, number>();
  for (const gr of invoice.po.goodsReceivings) {
    if (gr.status === "REJECTED") continue;
    for (const d of gr.details) {
      accepted.set(d.poDetailId, (accepted.get(d.poDetailId) || 0) + d.acceptedQuantity);
    }
  }

  for (const line of invoice.details) {
    if (!line.poDetailId) {
      issues.push(`รายการ ${line.amount} ไม่ผูกกับ PO detail`);
      continue;
    }
    const poLine = invoice.po.details.find((d) => d.id === line.poDetailId);
    if (!poLine) {
      issues.push(`ไม่พบ PO detail ${line.poDetailId}`);
      continue;
    }
    const grQty = accepted.get(line.poDetailId) || 0;
    if (line.quantity > grQty) {
      issues.push(`จำนวน Invoice เกิน GR ที่รับจริง (PO detail ${line.poDetailId})`);
    }
    if (line.quantity > poLine.quantity) {
      issues.push(`จำนวน Invoice เกินจำนวนสั่งใน PO`);
    }
  }

  if (invoice.grandTotal > invoice.po.grandTotal + 0.01) {
    issues.push("ยอด Invoice เกินยอด PO");
  }

  return {
    matched: issues.length === 0,
    issues,
    poNo: invoice.po.poNo,
    poTotal: invoice.po.grandTotal,
    invoiceTotal: invoice.grandTotal,
  };
}
