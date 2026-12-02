import type { Database } from "./types";

export function createSeedDatabase(): Database {
  const now = new Date().toISOString();

  const categories = [
    { id: 1, code: "IT", name: "ครุภัณฑ์คอมพิวเตอร์", isActive: true, createdAt: now },
    { id: 2, code: "OFFICE", name: "ครุภัณฑ์สำนักงาน", isActive: true, createdAt: now },
  ];

  const types = [
    { id: 1, categoryId: 1, code: "DESKTOP", name: "คอมพิวเตอร์ตั้งโต๊ะ", isActive: true },
    { id: 2, categoryId: 1, code: "NOTEBOOK", name: "โน้ตบุ๊ก", isActive: true },
    { id: 3, categoryId: 2, code: "PRINTER", name: "เครื่องพิมพ์", isActive: true },
  ];

  const brands = [
    { id: 1, code: "DELL", name: "Dell", isActive: true },
    { id: 2, code: "HP", name: "HP", isActive: true },
    { id: 3, code: "LENOVO", name: "Lenovo", isActive: true },
  ];

  const units = [
    { id: 1, code: "PCS", name: "เครื่อง", isActive: true },
    { id: 2, code: "SET", name: "ชุด", isActive: true },
  ];

  const vendors = [
    {
      id: 1,
      code: "V001",
      name: "บริษัท เทคโนโลยี จำกัด",
      taxId: "0105558000001",
      address: null,
      phone: "02-111-2222",
      email: "sales@tech.co.th",
      contactName: "คุณสมชาย",
      isActive: true,
      createdAt: now,
    },
    {
      id: 2,
      code: "V002",
      name: "บริษัท คอมเซิร์ฟ จำกัด",
      taxId: "0105558000002",
      address: null,
      phone: "02-333-4444",
      email: "quote@comserve.co.th",
      contactName: "คุณสมหญิง",
      isActive: true,
      createdAt: now,
    },
    {
      id: 3,
      code: "V003",
      name: "ห้างหุ้นส่วน ไอทีซัพพลาย",
      taxId: "0105558000003",
      address: null,
      phone: "02-555-6666",
      email: "info@itsupply.co.th",
      contactName: "คุณวิชัย",
      isActive: true,
      createdAt: now,
    },
  ];

  const departments = [
    { id: 1, code: "IT", name: "ฝ่ายเทคโนโลยีสารสนเทศ", isActive: true },
    { id: 2, code: "ADMIN", name: "ฝ่ายบริหาร", isActive: true },
    { id: 3, code: "PROC", name: "ฝ่ายจัดซื้อ", isActive: true },
  ];

  const employees = [
    {
      id: 1,
      code: "E1001",
      firstName: "อนันต์",
      lastName: "ใจดี",
      email: "anan@org.local",
      departmentId: 1,
      role: "REQUESTER",
      isActive: true,
    },
    {
      id: 2,
      code: "E2001",
      firstName: "สุดา",
      lastName: "อนุมัติ",
      email: "suda@org.local",
      departmentId: 2,
      role: "APPROVER",
      isActive: true,
    },
    {
      id: 3,
      code: "E3001",
      firstName: "มานพ",
      lastName: "จัดซื้อ",
      email: "manop@org.local",
      departmentId: 3,
      role: "PROCUREMENT",
      isActive: true,
    },
    {
      id: 4,
      code: "E4001",
      firstName: "วิไล",
      lastName: "ตรวจรับ",
      email: "wilai@org.local",
      departmentId: 1,
      role: "RECEIVER",
      isActive: true,
    },
  ];

  const fiscalYears = [
    {
      id: 1,
      year: 2026,
      startDate: "2025-10-01T00:00:00.000Z",
      endDate: "2026-09-30T00:00:00.000Z",
      isActive: true,
    },
  ];

  const budgets = [
    {
      id: 1,
      fiscalYearId: 1,
      departmentId: 1,
      budgetCode: "BG-IT-2026",
      budgetName: "งบครุภัณฑ์คอมพิวเตอร์ 2569",
      allocatedAmount: 500000,
      usedAmount: 0,
      reservedAmount: 0,
      isActive: true,
    },
  ];

  const purchaseRequests = [
    {
      id: 1,
      prNo: "PR-2026-000001",
      prDate: "2026-11-26T00:00:00.000Z",
      departmentId: 1,
      requestUserId: 1,
      budgetId: 1,
      budgetYear: 2026,
      purchaseReason: "จัดซื้อคอมพิวเตอร์สำหรับสำนักงาน",
      totalAmount: 150000,
      status: "DRAFT",
      revisionNo: 0,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const purchaseRequestDetails = [
    {
      id: 1,
      prId: 1,
      assetCategoryId: 1,
      assetTypeId: 1,
      itemName: "Desktop Computer",
      specification: "CPU Core i7 RAM 32GB SSD 1TB",
      quantity: 5,
      unitId: 1,
      estimatedPrice: 30000,
      totalPrice: 150000,
    },
  ];

  return {
    counters: {
      categories: 2,
      types: 3,
      brands: 3,
      units: 2,
      vendors: 3,
      departments: 3,
      employees: 4,
      fiscalYears: 1,
      budgets: 1,
      purchaseRequests: 1,
      purchaseRequestDetails: 1,
      prAttachments: 0,
      prApprovals: 0,
      rfqs: 0,
      rfqDetails: 0,
      rfqVendors: 0,
      quotations: 0,
      quotationDetails: 0,
      quotationCompares: 0,
      vendorSelections: 0,
      purchaseOrders: 0,
      purchaseOrderDetails: 0,
      poApprovals: 0,
      poAttachments: 0,
      poRevisions: 0,
      goodsReceivings: 0,
      goodsReceivingDetails: 0,
      receivingInspections: 0,
      receivingAttachments: 0,
      receivingSerials: 0,
      vendorInvoices: 0,
      vendorInvoiceDetails: 0,
      payments: 0,
      paymentDetails: 0,
      paymentHistories: 0,
      auditLogs: 0,
      documentSequences: 1,
    },
    categories,
    types,
    brands,
    units,
    vendors,
    departments,
    employees,
    fiscalYears,
    budgets,
    purchaseRequests,
    purchaseRequestDetails,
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
    documentSequences: [{ id: 1, docType: "PR", year: 2026, lastNumber: 1 }],
  };
}
