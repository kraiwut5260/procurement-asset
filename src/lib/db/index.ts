import { db, nextId, nowIso, save, groupByStatus, resetDb } from "./store";
import type {
  Budget,
  Employee,
  GoodsReceiving,
  Payment,
  PrApproval,
  PurchaseOrder,
  PurchaseRequest,
  Quotation,
  ReceivingSerial,
  Rfq,
  VendorInvoice,
} from "./types";

export { db, save, resetDb, nextId, nowIso, groupByStatus };

function byId<T extends { id: number }>(rows: T[], id: number) {
  return rows.find((r) => r.id === id) || null;
}

export function getDepartment(id: number) {
  return byId(db().departments, id);
}

export function getEmployee(id: number) {
  return byId(db().employees, id);
}

export function getBudget(id: number) {
  return byId(db().budgets, id);
}

export function getVendor(id: number) {
  return byId(db().vendors, id);
}

export function getUnit(id: number) {
  return byId(db().units, id);
}

export function getCategory(id: number) {
  return byId(db().categories, id);
}

export function getType(id: number) {
  return byId(db().types, id);
}

export function getFiscalYear(id: number) {
  return byId(db().fiscalYears, id);
}

export function employeeWithDept(emp: Employee) {
  return { ...emp, department: getDepartment(emp.departmentId) };
}

export function budgetWithRels(b: Budget) {
  return {
    ...b,
    department: getDepartment(b.departmentId),
    fiscalYear: getFiscalYear(b.fiscalYearId),
  };
}

export function prDetails(prId: number) {
  return db()
    .purchaseRequestDetails.filter((d) => d.prId === prId)
    .map((d) => ({
      ...d,
      unit: getUnit(d.unitId),
      assetCategory: getCategory(d.assetCategoryId),
      assetType: getType(d.assetTypeId),
    }));
}

export function prApprovals(prId: number, order: "asc" | "desc" = "desc") {
  const rows = db()
    .prApprovals.filter((a) => a.prId === prId)
    .map((a) => ({ ...a, approver: getEmployee(a.approverId) }));
  return rows.sort((a, b) =>
    order === "asc"
      ? a.actionAt.localeCompare(b.actionAt)
      : b.actionAt.localeCompare(a.actionAt)
  );
}

export function hydratePr(
  pr: PurchaseRequest,
  opts?: {
    approvalsOrder?: "asc" | "desc";
    withRfqs?: boolean;
    withPos?: boolean;
  }
) {
  return {
    ...pr,
    department: getDepartment(pr.departmentId),
    requestUser: getEmployee(pr.requestUserId),
    budget: pr.budgetId ? getBudget(pr.budgetId) : null,
    details: prDetails(pr.id),
    approvals: prApprovals(pr.id, opts?.approvalsOrder ?? "desc"),
    ...(opts?.withRfqs ? { rfqs: db().rfqs.filter((r) => r.prId === pr.id) } : {}),
    ...(opts?.withPos
      ? { purchaseOrders: db().purchaseOrders.filter((p) => p.prId === pr.id) }
      : {}),
  };
}

export function listPurchaseRequests() {
  return db()
    .purchaseRequests.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((pr) => hydratePr(pr));
}

export function getPurchaseRequest(id: number) {
  const pr = byId(db().purchaseRequests, id);
  return pr ? hydratePr(pr, { approvalsOrder: "asc", withRfqs: true, withPos: true }) : null;
}

export function hydrateRfq(rfq: Rfq) {
  return {
    ...rfq,
    pr: byId(db().purchaseRequests, rfq.prId),
    details: db().rfqDetails.filter((d) => d.rfqId === rfq.id),
    vendors: db()
      .rfqVendors.filter((v) => v.rfqId === rfq.id)
      .map((v) => ({ ...v, vendor: getVendor(v.vendorId) })),
    quotations: db()
      .quotations.filter((q) => q.rfqId === rfq.id)
      .map((q) => hydrateQuotation(q, false)),
  };
}

export function hydrateQuotation(q: Quotation, withRfq = true) {
  return {
    ...q,
    vendor: getVendor(q.vendorId),
    details: db().quotationDetails.filter((d) => d.quotationId === q.id),
    ...(withRfq
      ? {
          rfq: (() => {
            const rfq = byId(db().rfqs, q.rfqId);
            return rfq
              ? { ...rfq, pr: byId(db().purchaseRequests, rfq.prId) }
              : null;
          })(),
        }
      : {}),
  };
}

export function hydratePo(po: PurchaseOrder) {
  return {
    ...po,
    vendor: getVendor(po.vendorId),
    pr: byId(db().purchaseRequests, po.prId),
    quotation: po.quotationId ? byId(db().quotations, po.quotationId) : null,
    details: db().purchaseOrderDetails.filter((d) => d.poId === po.id),
    approvals: db()
      .poApprovals.filter((a) => a.poId === po.id)
      .map((a) => ({ ...a, approver: getEmployee(a.approverId) })),
    goodsReceivings: db().goodsReceivings.filter((g) => g.poId === po.id),
  };
}

export function hydrateGr(gr: GoodsReceiving) {
  return {
    ...gr,
    po: byId(db().purchaseOrders, gr.poId),
    vendor: getVendor(gr.vendorId),
    receiver: getEmployee(gr.receiverUserId),
    details: db()
      .goodsReceivingDetails.filter((d) => d.grId === gr.id)
      .map((d) => ({
        ...d,
        serials: db().receivingSerials.filter((s) => s.grDetailId === d.id),
        poDetail: byId(db().purchaseOrderDetails, d.poDetailId),
      })),
    inspections: db().receivingInspections.filter((i) => i.grId === gr.id),
  };
}

export function hydrateInvoice(inv: VendorInvoice) {
  const po = byId(db().purchaseOrders, inv.poId);
  return {
    ...inv,
    vendor: getVendor(inv.vendorId),
    details: db().vendorInvoiceDetails.filter((d) => d.invoiceId === inv.id),
    payments: db()
      .payments.filter((p) => p.invoiceId === inv.id)
      .map((p) => ({
        ...p,
        history: db()
          .paymentHistories.filter((h) => h.paymentId === p.id)
          .sort((a, b) => b.changedAt.localeCompare(a.changedAt)),
        details: db().paymentDetails.filter((d) => d.paymentId === p.id),
      })),
    po: po
      ? {
          ...po,
          details: db().purchaseOrderDetails.filter((d) => d.poId === po.id),
          goodsReceivings: db()
            .goodsReceivings.filter((g) => g.poId === po.id)
            .map((g) => ({
              ...g,
              details: db()
                .goodsReceivingDetails.filter((d) => d.grId === g.id)
                .map((d) => ({
                  ...d,
                  serials: db().receivingSerials.filter((s) => s.grDetailId === d.id),
                })),
            })),
        }
      : null,
  };
}

export function hydratePayment(p: Payment) {
  const invoice = byId(db().vendorInvoices, p.invoiceId);
  return {
    ...p,
    details: db().paymentDetails.filter((d) => d.paymentId === p.id),
    history: db()
      .paymentHistories.filter((h) => h.paymentId === p.id)
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt)),
    invoice: invoice
      ? {
          ...invoice,
          vendor: getVendor(invoice.vendorId),
          po: byId(db().purchaseOrders, invoice.poId),
        }
      : null,
  };
}

export function hydrateSerialDeep(s: ReceivingSerial) {
  const grDetail = byId(db().goodsReceivingDetails, s.grDetailId);
  if (!grDetail) return { ...s, grDetail: null };
  const gr = byId(db().goodsReceivings, grDetail.grId);
  const po = gr ? byId(db().purchaseOrders, gr.poId) : null;
  const pr = po ? byId(db().purchaseRequests, po.prId) : null;
  return {
    ...s,
    grDetail: {
      ...grDetail,
      inspections: db().receivingInspections.filter((i) => i.grDetailId === grDetail.id),
      gr: gr
        ? {
            ...gr,
            inspections: db().receivingInspections.filter((i) => i.grId === gr.id),
            vendor: getVendor(gr.vendorId),
            po: po
              ? {
                  ...po,
                  vendor: getVendor(po.vendorId),
                  pr: pr
                    ? { ...pr, department: getDepartment(pr.departmentId) }
                    : null,
                }
              : null,
          }
        : null,
    },
  };
}

export function nextDocNo(docType: string, year = new Date().getFullYear()) {
  const data = db();
  let seq = data.documentSequences.find((s) => s.docType === docType && s.year === year);
  if (!seq) {
    seq = { id: nextId("documentSequences"), docType, year, lastNumber: 1 };
    data.documentSequences.push(seq);
  } else {
    seq.lastNumber += 1;
  }
  save();
  return `${docType}-${year}-${String(seq.lastNumber).padStart(6, "0")}`;
}

export function writeAudit(params: {
  entityType: string;
  entityId: number;
  action: string;
  userId?: number | null;
  beforeData?: unknown;
  afterData?: unknown;
}) {
  const data = db();
  data.auditLogs.push({
    id: nextId("auditLogs"),
    entityType: params.entityType,
    entityId: params.entityId,
    action: params.action,
    userId: params.userId ?? null,
    beforeData: params.beforeData ? JSON.stringify(params.beforeData) : null,
    afterData: params.afterData ? JSON.stringify(params.afterData) : null,
    createdAt: nowIso(),
  });
  save();
}

export function listPendingApprovals() {
  return db()
    .purchaseRequests.filter((pr) => pr.status === "SUBMITTED")
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
    .map((pr) => hydratePr(pr));
}

export function listRecentApprovals(take = 20) {
  return db()
    .prApprovals.slice()
    .sort((a, b) => b.actionAt.localeCompare(a.actionAt))
    .slice(0, take)
    .map((a: PrApproval) => {
      const pr = byId(db().purchaseRequests, a.prId);
      return {
        ...a,
        approver: getEmployee(a.approverId),
        pr: pr ? { ...pr, department: getDepartment(pr.departmentId) } : null,
      };
    });
}
