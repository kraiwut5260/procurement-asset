import { ok } from "@/lib/api";
import { listPendingApprovals, listRecentApprovals } from "@/lib/db";

export async function GET() {
  return ok({
    pending: listPendingApprovals(),
    recent: listRecentApprovals(20),
  });
}
