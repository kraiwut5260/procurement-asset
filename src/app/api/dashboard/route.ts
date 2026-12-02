import { ok } from "@/lib/api";
import { budgetWithRels, db, getDepartment, getEmployee, groupByStatus } from "@/lib/db";

export async function GET() {
  const data = db();
  const recentPr = data.purchaseRequests
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5)
    .map((pr) => ({
      ...pr,
      department: getDepartment(pr.departmentId),
      requestUser: getEmployee(pr.requestUserId),
    }));

  return ok({
    prCount: groupByStatus(data.purchaseRequests),
    pendingApproval: data.purchaseRequests.filter((p) => p.status === "SUBMITTED").length,
    rfqCount: groupByStatus(data.rfqs),
    poCount: groupByStatus(data.purchaseOrders),
    grCount: groupByStatus(data.goodsReceivings),
    budgets: data.budgets.map(budgetWithRels),
    recentPr,
  });
}
