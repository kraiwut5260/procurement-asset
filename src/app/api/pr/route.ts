import { ok, fail, readJson } from "@/lib/api";
import { nextDocNo } from "@/lib/doc-number";
import { writeAudit } from "@/lib/audit";
import { db, getBudget, hydratePr, listPurchaseRequests, nextId, nowIso, save } from "@/lib/db";

export async function GET() {
  return ok(listPurchaseRequests());
}

type PrBody = {
  department_id: number;
  request_user_id: number;
  budget_id?: number;
  budget_year: number;
  purchase_reason: string;
  pr_date?: string;
  details: Array<{
    asset_category_id: number;
    asset_type_id: number;
    item_name: string;
    specification?: string;
    quantity: number;
    unit_id: number;
    estimated_price: number;
  }>;
};

export async function POST(req: Request) {
  const body = await readJson<PrBody>(req);
  if (!body.details?.length) return fail("ต้องมีรายการสินค้าอย่างน้อย 1 รายการ");
  if (!body.purchase_reason?.trim()) return fail("ต้องระบุเหตุผลในการจัดซื้อ");

  const total = body.details.reduce((sum, d) => sum + d.quantity * d.estimated_price, 0);

  if (body.budget_id) {
    const budget = getBudget(body.budget_id);
    if (!budget) return fail("ไม่พบงบประมาณ");
    const available = budget.allocatedAmount - budget.usedAmount - budget.reservedAmount;
    if (total > available) {
      return fail(
        `วงเงินคงเหลือไม่พอ (คงเหลือ ${available.toLocaleString("th-TH")} บาท, ขอ ${total.toLocaleString("th-TH")} บาท)`
      );
    }
  }

  const prNo = await nextDocNo("PR", body.budget_year || new Date().getFullYear());
  const data = db();
  const now = nowIso();
  const pr = {
    id: nextId("purchaseRequests"),
    prNo,
    prDate: body.pr_date ? new Date(body.pr_date).toISOString() : now,
    departmentId: body.department_id,
    requestUserId: body.request_user_id,
    budgetId: body.budget_id ?? null,
    budgetYear: body.budget_year,
    purchaseReason: body.purchase_reason,
    totalAmount: total,
    status: "DRAFT",
    revisionNo: 0,
    createdAt: now,
    updatedAt: now,
  };
  data.purchaseRequests.push(pr);

  for (const d of body.details) {
    data.purchaseRequestDetails.push({
      id: nextId("purchaseRequestDetails"),
      prId: pr.id,
      assetCategoryId: d.asset_category_id,
      assetTypeId: d.asset_type_id,
      itemName: d.item_name,
      specification: d.specification ?? null,
      quantity: d.quantity,
      unitId: d.unit_id,
      estimatedPrice: d.estimated_price,
      totalPrice: d.quantity * d.estimated_price,
    });
  }
  save();

  const result = hydratePr(pr);
  await writeAudit({
    entityType: "PR",
    entityId: pr.id,
    action: "CREATE",
    userId: body.request_user_id,
    afterData: result,
  });

  return ok(result, 201);
}
