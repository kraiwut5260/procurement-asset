import { ok, fail, readJson } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { budgetWithRels, db, nextId, save } from "@/lib/db";

export async function GET() {
  const budgets = db()
    .budgets.slice()
    .sort((a, b) => b.id - a.id)
    .map(budgetWithRels);
  return ok(budgets);
}

type Body = {
  fiscal_year_id: number;
  department_id: number;
  budget_code: string;
  budget_name: string;
  allocated_amount: number;
  user_id?: number;
};

export async function POST(req: Request) {
  const body = await readJson<Body>(req);
  if (!body.budget_code?.trim() || !body.budget_name?.trim()) {
    return fail("ต้องระบุรหัสและชื่องบประมาณ");
  }
  if (body.allocated_amount < 0) return fail("วงเงินต้องไม่ติดลบ");

  const data = db();
  const dup = data.budgets.some(
    (b) =>
      b.fiscalYearId === body.fiscal_year_id &&
      b.departmentId === body.department_id &&
      b.budgetCode === body.budget_code
  );
  if (dup) return fail("สร้างงบประมาณไม่สำเร็จ (อาจรหัสซ้ำ)");

  const budget = {
    id: nextId("budgets"),
    fiscalYearId: body.fiscal_year_id,
    departmentId: body.department_id,
    budgetCode: body.budget_code,
    budgetName: body.budget_name,
    allocatedAmount: body.allocated_amount,
    usedAmount: 0,
    reservedAmount: 0,
    isActive: true,
  };
  data.budgets.push(budget);
  save();

  const result = budgetWithRels(budget);
  await writeAudit({
    entityType: "BUDGET",
    entityId: budget.id,
    action: "CREATE",
    userId: body.user_id,
    afterData: result,
  });

  return ok(result, 201);
}
