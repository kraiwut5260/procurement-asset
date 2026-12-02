import { ok, fail } from "@/lib/api";
import { getPurchaseRequest } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const pr = getPurchaseRequest(Number(id));
  if (!pr) return fail("ไม่พบ PR", 404);
  return ok(pr);
}
