import { writeAudit as writeAuditDb } from "./db";

export async function writeAudit(params: {
  entityType: string;
  entityId: number;
  action: string;
  userId?: number | null;
  beforeData?: unknown;
  afterData?: unknown;
}) {
  writeAuditDb(params);
}
