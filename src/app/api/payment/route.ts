import { ok, fail, readJson } from "@/lib/api";
import { nextDocNo } from "@/lib/doc-number";
import { writeAudit } from "@/lib/audit";
import { db, hydratePayment, nextId, nowIso, save } from "@/lib/db";

export async function GET() {
  const rows = db()
    .payments.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(hydratePayment);
  return ok(rows);
}

type PaymentBody = {
  invoice_id: number;
  method?: string;
  user_id?: number;
  payment_date?: string;
};

export async function POST(req: Request) {
  const body = await readJson<PaymentBody>(req);
  const data = db();

  const invoice = data.vendorInvoices.find((i) => i.id === body.invoice_id);
  if (!invoice) return fail("ไม่พบใบแจ้งหนี้", 404);
  if (invoice.status !== "APPROVED") {
    return fail("สร้างการจ่ายได้เฉพาะ Invoice ที่ APPROVED");
  }

  const existingPayments = data.payments.filter((p) => p.invoiceId === invoice.id);
  if (existingPayments.some((p) => p.status === "PAID" || p.status === "PROCESSING")) {
    return fail("มีรายการจ่ายเงินของ Invoice นี้อยู่แล้ว");
  }

  const po = data.purchaseOrders.find((p) => p.id === invoice.poId);
  const invoiceDetails = data.vendorInvoiceDetails.filter((d) => d.invoiceId === invoice.id);
  const accepted = new Map<number, number>();
  if (po) {
    for (const gr of data.goodsReceivings.filter((g) => g.poId === po.id)) {
      if (gr.status === "REJECTED") continue;
      for (const d of data.goodsReceivingDetails.filter((x) => x.grId === gr.id)) {
        accepted.set(d.poDetailId, (accepted.get(d.poDetailId) || 0) + d.acceptedQuantity);
      }
    }
  }
  for (const line of invoiceDetails) {
    if (!line.poDetailId) continue;
    const grQty = accepted.get(line.poDetailId) || 0;
    if (line.quantity > grQty) {
      return fail("การชำระเงินถูกระงับ: Invoice ไม่ตรงกับ GR");
    }
  }

  const year = new Date().getFullYear();
  const paymentNo = await nextDocNo("PAY", year);
  const now = nowIso();

  const payment = {
    id: nextId("payments"),
    paymentNo,
    paymentDate: body.payment_date ? new Date(body.payment_date).toISOString() : now,
    invoiceId: invoice.id,
    amount: invoice.grandTotal,
    method: body.method || "TRANSFER",
    status: "PENDING",
    createdAt: now,
  };
  data.payments.push(payment);

  data.paymentDetails.push({
    id: nextId("paymentDetails"),
    paymentId: payment.id,
    description: `ชำระตาม Invoice ${invoice.invoiceNo} / PO ${po?.poNo || "-"}`,
    amount: invoice.grandTotal,
  });

  data.paymentHistories.push({
    id: nextId("paymentHistories"),
    paymentId: payment.id,
    status: "PENDING",
    note: "สร้างรายการจ่ายเงิน",
    changedAt: now,
  });
  save();

  const result = hydratePayment(payment);
  await writeAudit({
    entityType: "PAYMENT",
    entityId: payment.id,
    action: "CREATE",
    userId: body.user_id,
    afterData: result,
  });

  return ok(result, 201);
}
