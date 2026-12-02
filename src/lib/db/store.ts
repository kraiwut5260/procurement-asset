import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import type { Database } from "./types";
import { createSeedDatabase } from "./seed";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

type GlobalDb = { __procurementDb?: Database };

function emptyDatabase(): Database {
  return {
    counters: {},
    categories: [],
    types: [],
    brands: [],
    units: [],
    vendors: [],
    departments: [],
    employees: [],
    fiscalYears: [],
    budgets: [],
    purchaseRequests: [],
    purchaseRequestDetails: [],
    prAttachments: [],
    prApprovals: [],
    rfqs: [],
    rfqDetails: [],
    rfqVendors: [],
    quotations: [],
    quotationDetails: [],
    quotationCompares: [],
    vendorSelections: [],
    purchaseOrders: [],
    purchaseOrderDetails: [],
    poApprovals: [],
    poAttachments: [],
    poRevisions: [],
    goodsReceivings: [],
    goodsReceivingDetails: [],
    receivingInspections: [],
    receivingAttachments: [],
    receivingSerials: [],
    vendorInvoices: [],
    vendorInvoiceDetails: [],
    payments: [],
    paymentDetails: [],
    paymentHistories: [],
    auditLogs: [],
    documentSequences: [],
  };
}

function loadFromDisk(): Database {
  if (!existsSync(DB_PATH)) {
    const seeded = createSeedDatabase();
    persist(seeded);
    return seeded;
  }
  try {
    const raw = readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Database;
    return { ...emptyDatabase(), ...parsed, counters: parsed.counters || {} };
  } catch {
    const seeded = createSeedDatabase();
    persist(seeded);
    return seeded;
  }
}

function persist(db: Database) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

function getMemory(): Database {
  const g = globalThis as unknown as GlobalDb;
  if (!g.__procurementDb) {
    g.__procurementDb = loadFromDisk();
  }
  return g.__procurementDb;
}

export function db(): Database {
  return getMemory();
}

export function save() {
  persist(getMemory());
}

export function resetDb() {
  const seeded = createSeedDatabase();
  const g = globalThis as unknown as GlobalDb;
  g.__procurementDb = seeded;
  persist(seeded);
  return seeded;
}

export function nextId(table: string): number {
  const data = getMemory();
  const current = data.counters[table] || 0;
  const next = current + 1;
  data.counters[table] = next;
  return next;
}

export function nowIso() {
  return new Date().toISOString();
}

export function groupByStatus<T extends { status: string }>(rows: T[]) {
  const map = new Map<string, number>();
  for (const row of rows) {
    map.set(row.status, (map.get(row.status) || 0) + 1);
  }
  return [...map.entries()].map(([status, _count]) => ({ status, _count }));
}
