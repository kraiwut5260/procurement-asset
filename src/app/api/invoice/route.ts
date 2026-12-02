import { ok, fail, readJson } from "@/lib/api";
import { nextDocNo } from "@/lib/doc-number";
import { writeAudit } from "@/lib/audit";
import { db, hydrateInvoice, nextId, nowIso, save } from "@/lib/db";

export async function GET() {
  const rows = db()
    .vendorInvoices.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(hydrateInvoice);
  return ok(rows);
}

type InvoiceBody = {
  po_id: number;
  invoice_no?: string;
  invoice_date?: string;
  user_id?: number;
  vat_rate?: number;
};

export async function POST(req: Request) {
  const body = await readJson<InvoiceBody>(req);
  const data = db();

  const po = data.purchaseOrders.find((p) => p.id === body.po_id);
  if (!po) return fail("ไม่พบ PO", 404);
  if (!["SENT", "PARTIAL", "COMPLETED"].includes(po.status)) {
    return fail("สร้างใบแจ้งหนี้ได้เมื่อ PO ถูกส่ง/ตรวจรับแล้ว");
  }

  const poDetails = data.purchaseOrderDetails.filter((d) => d.poId === po.id);
  const grs = data.goodsReceivings.filter((g) => g.poId === po.id);
  const pr = data.purchaseRequests.find((p) => p.id === po.prId);

  const acceptedByPoDetail = new Map<number, number>();
  for (const gr of grs) {
    if (["REJECTED", "DRAFT"].includes(gr.status)) continue;
    for (const d of data.goodsReceivingDetails.filter((x) => x.grId === gr.id)) {
      acceptedByPoDetail.set(
        d.poDetailId,
        (acceptedByPoDetail.get(d.poDetailId) || 0) + d.acceptedQuantity
      );
    }
  }

  const billable = poDetails
    .map((d) => {
      const accepted = acceptedByPoDetail.get(d.id) || 0;
      return {
        poDetailId: d.id,
        itemName: d.itemName,
        quantity: accepted,
        unitPrice: d.unitPrice,
        amount: accepted * d.unitPrice,
      };
    })
    .filter((d) => d.quantity > 0);

  if (!billable.length) {
    return fail("ยังไม่มีรายการที่ผ่านการตรวจรับสำหรับออกใบแจ้งหนี้");
  }

  const subTotal = billable.reduce((s, d) => s + d.amount, 0);
  const vatRate = body.vat_rate ?? 0.07;
  const vatAmount = Math.round(subTotal * vatRate * 100) / 100;
  const grandTotal = subTotal + vatAmount;

  if (grandTotal > po.grandTotal + 0.01) {
    return fail("ยอด Invoice เกินยอด PO");
  }

  const invoiceNo = body.invoice_no || (await nextDocNo("INV", pr?.budgetYear || new Date().getFullYear()));
  if (data.vendorInvoices.some((i) => i.invoiceNo === invoiceNo)) {
    return fail("เลขที่ใบแจ้งหนี้ซ้ำ");
  }

  const invoice = {
    id: nextId("vendorInvoices"),
    invoiceNo,
    invoiceDate: body.invoice_date ? new Date(body.invoice_date).toISOString() : nowIso(),
    poId: po.id,
    vendorId: po.vendorId,
    subTotal,
    vatAmount,
    grandTotal,
    status: "DRAFT",
    createdAt: nowIso(),
  };
  data.vendorInvoices.push(invoice);

  for (const d of billable) {
    data.vendorInvoiceDetails.push({
      id: nextId("vendorInvoiceDetails"),
      invoiceId: invoice.id,
      poDetailId: d.poDetailId,
      itemName: d.itemName,
      quantity: d.quantity,
      unitPrice: d.unitPrice,
      amount: d.amount,
    });
  }
  save();

  const result = hydrateInvoice(invoice);
  await writeAudit({
    entityType: "INVOICE",
    entityId: invoice.id,
    action: "CREATE",
    userId: body.user_id,
    afterData: result,
  });

  return ok(result, 201);
}
