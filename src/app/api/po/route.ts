import { ok, fail, readJson } from "@/lib/api";
import { nextDocNo } from "@/lib/doc-number";
import { writeAudit } from "@/lib/audit";
import { db, hydratePo, nextId, nowIso, save } from "@/lib/db";

export async function GET() {
  const rows = db()
    .purchaseOrders.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(hydratePo);
  return ok(rows);
}

type PoBody = {
  pr_id: number;
  quotation_id?: number;
  vendor_id: number;
  delivery_date?: string;
  po_date?: string;
  user_id?: number;
  vat_rate?: number;
  details?: Array<{
    pr_detail_id?: number;
    item_name: string;
    quantity: number;
    unit_price: number;
  }>;
};

export async function POST(req: Request) {
  const body = await readJson<PoBody>(req);
  const data = db();

  const pr = data.purchaseRequests.find((p) => p.id === body.pr_id);
  if (!pr) return fail("ไม่พบ PR", 404);
  if (pr.status !== "APPROVED") return fail("PO ต้องอ้างอิง PR ที่อนุมัติแล้ว");

  const prDetails = data.purchaseRequestDetails.filter((d) => d.prId === pr.id);
  let details = body.details;
  let vendorId = body.vendor_id;

  if (body.quotation_id) {
    const quotation = data.quotations.find((q) => q.id === body.quotation_id);
    if (!quotation || quotation.status !== "SELECTED") {
      return fail("ต้องเลือกใบเสนอราคาที่ SELECTED แล้ว");
    }
    vendorId = quotation.vendorId;
    const qDetails = data.quotationDetails.filter((d) => d.quotationId === quotation.id);
    details = qDetails.map((d) => ({
      item_name: d.itemName,
      quantity: d.quantity,
      unit_price: d.unitPrice,
      pr_detail_id: prDetails.find((pd) => pd.itemName === d.itemName)?.id,
    }));
  }

  if (!details?.length) {
    details = prDetails.map((d) => ({
      pr_detail_id: d.id,
      item_name: d.itemName,
      quantity: d.quantity,
      unit_price: d.estimatedPrice,
    }));
  }

  const subTotal = details.reduce((s, d) => s + d.quantity * d.unit_price, 0);
  const vatRate = body.vat_rate ?? 0.07;
  const vatAmount = Math.round(subTotal * vatRate * 100) / 100;
  const grandTotal = subTotal + vatAmount;
  const poNo = await nextDocNo("PO", pr.budgetYear);
  const now = nowIso();

  const po = {
    id: nextId("purchaseOrders"),
    poNo,
    poDate: body.po_date ? new Date(body.po_date).toISOString() : now,
    prId: pr.id,
    quotationId: body.quotation_id ?? null,
    vendorId,
    deliveryDate: body.delivery_date ? new Date(body.delivery_date).toISOString() : null,
    currency: "THB",
    subTotal,
    vatAmount,
    grandTotal,
    status: "DRAFT",
    revisionNo: 0,
    createdAt: now,
    updatedAt: now,
  };
  data.purchaseOrders.push(po);

  for (const d of details) {
    data.purchaseOrderDetails.push({
      id: nextId("purchaseOrderDetails"),
      poId: po.id,
      prDetailId: d.pr_detail_id ?? null,
      itemName: d.item_name,
      quantity: d.quantity,
      unitPrice: d.unit_price,
      amount: d.quantity * d.unit_price,
      receivedQty: 0,
    });
  }
  save();

  const result = hydratePo(po);
  await writeAudit({
    entityType: "PO",
    entityId: po.id,
    action: "CREATE",
    userId: body.user_id,
    afterData: result,
  });

  return ok(result, 201);
}
