import { ok, fail, readJson } from "@/lib/api";
import { nextDocNo } from "@/lib/doc-number";
import { writeAudit } from "@/lib/audit";
import { db, hydrateQuotation, nextId, nowIso, save } from "@/lib/db";

export async function GET() {
  const rows = db()
    .quotations.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((q) => hydrateQuotation(q));
  return ok(rows);
}

type QuotationBody = {
  rfq_id: number;
  vendor_id: number;
  quotation_date?: string;
  validity_days?: number;
  vat_rate?: number;
  user_id?: number;
  details: Array<{
    rfq_detail_id: number;
    item_name: string;
    quantity: number;
    unit_price: number;
    brand?: string;
    remark?: string;
  }>;
};

export async function POST(req: Request) {
  const body = await readJson<QuotationBody>(req);
  const data = db();
  const rfq = data.rfqs.find((r) => r.id === body.rfq_id);
  if (!rfq) return fail("ไม่พบ RFQ", 404);
  if (!["SENT", "CLOSED"].includes(rfq.status)) {
    return fail("รับใบเสนอราคาได้เมื่อ RFQ ถูกส่งแล้ว");
  }
  const allowed = data.rfqVendors.some(
    (v) => v.rfqId === rfq.id && v.vendorId === body.vendor_id
  );
  if (!allowed) return fail("ผู้ขายนี้ไม่ได้อยู่ในรายชื่อ RFQ");

  const pr = data.purchaseRequests.find((p) => p.id === rfq.prId);
  const subTotal = body.details.reduce((s, d) => s + d.quantity * d.unit_price, 0);
  const vatRate = body.vat_rate ?? 0.07;
  const vatAmount = Math.round(subTotal * vatRate * 100) / 100;
  const grandTotal = subTotal + vatAmount;
  const quotationNo = await nextDocNo("QT", pr?.budgetYear || new Date().getFullYear());

  const quotation = {
    id: nextId("quotations"),
    quotationNo,
    quotationDate: body.quotation_date
      ? new Date(body.quotation_date).toISOString()
      : nowIso(),
    rfqId: rfq.id,
    vendorId: body.vendor_id,
    currency: "THB",
    subTotal,
    vatAmount,
    grandTotal,
    validityDays: body.validity_days ?? null,
    status: "RECEIVED",
    createdAt: nowIso(),
  };
  data.quotations.push(quotation);

  for (const d of body.details) {
    data.quotationDetails.push({
      id: nextId("quotationDetails"),
      quotationId: quotation.id,
      rfqDetailId: d.rfq_detail_id,
      itemName: d.item_name,
      quantity: d.quantity,
      unitPrice: d.unit_price,
      amount: d.quantity * d.unit_price,
      brand: d.brand ?? null,
      remark: d.remark ?? null,
    });
  }

  for (const v of data.rfqVendors.filter(
    (x) => x.rfqId === rfq.id && x.vendorId === body.vendor_id
  )) {
    v.status = "RESPONDED";
  }
  save();

  const result = hydrateQuotation(quotation, false);
  await writeAudit({
    entityType: "QUOTATION",
    entityId: quotation.id,
    action: "CREATE",
    userId: body.user_id,
    afterData: result,
  });

  return ok(result, 201);
}
