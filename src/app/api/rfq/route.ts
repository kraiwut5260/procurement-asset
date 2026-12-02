import { ok, fail, readJson } from "@/lib/api";
import { nextDocNo } from "@/lib/doc-number";
import { writeAudit } from "@/lib/audit";
import { db, hydrateRfq, nextId, nowIso, save } from "@/lib/db";

export async function GET() {
  const rows = db()
    .rfqs.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(hydrateRfq);
  return ok(rows);
}

type RfqBody = {
  pr_id: number;
  due_date?: string;
  vendor_ids: number[];
  user_id?: number;
};

export async function POST(req: Request) {
  const body = await readJson<RfqBody>(req);
  if (!body.vendor_ids?.length) return fail("ต้องเลือกผู้ขายอย่างน้อย 1 ราย");

  const data = db();
  const pr = data.purchaseRequests.find((p) => p.id === body.pr_id);
  if (!pr) return fail("ไม่พบ PR", 404);
  if (pr.status !== "APPROVED") return fail("สร้าง RFQ ได้เฉพาะ PR ที่อนุมัติแล้ว");

  const prDetails = data.purchaseRequestDetails.filter((d) => d.prId === pr.id);
  const rfqNo = await nextDocNo("RFQ", pr.budgetYear);
  const now = nowIso();
  const rfq = {
    id: nextId("rfqs"),
    rfqNo,
    rfqDate: now,
    prId: pr.id,
    dueDate: body.due_date ? new Date(body.due_date).toISOString() : null,
    status: "DRAFT",
    createdAt: now,
    updatedAt: now,
  };
  data.rfqs.push(rfq);

  for (const d of prDetails) {
    data.rfqDetails.push({
      id: nextId("rfqDetails"),
      rfqId: rfq.id,
      prDetailId: d.id,
      itemName: d.itemName,
      quantity: d.quantity,
      specification: d.specification,
    });
  }
  for (const vendorId of body.vendor_ids) {
    data.rfqVendors.push({
      id: nextId("rfqVendors"),
      rfqId: rfq.id,
      vendorId,
      sentAt: null,
      status: "PENDING",
    });
  }
  save();

  const result = hydrateRfq(rfq);
  await writeAudit({
    entityType: "RFQ",
    entityId: rfq.id,
    action: "CREATE",
    userId: body.user_id,
    afterData: result,
  });

  return ok(result, 201);
}
