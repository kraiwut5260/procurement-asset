export type AssetCategory = {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
  createdAt: string;
};

export type AssetType = {
  id: number;
  categoryId: number;
  code: string;
  name: string;
  isActive: boolean;
};

export type AssetBrand = {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
};

export type AssetUnit = {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
};

export type Vendor = {
  id: number;
  code: string;
  name: string;
  taxId: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  contactName: string | null;
  isActive: boolean;
  createdAt: string;
};

export type Department = {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
};

export type Employee = {
  id: number;
  code: string;
  firstName: string;
  lastName: string;
  email: string | null;
  departmentId: number;
  role: string;
  isActive: boolean;
};

export type FiscalYear = {
  id: number;
  year: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

export type Budget = {
  id: number;
  fiscalYearId: number;
  departmentId: number;
  budgetCode: string;
  budgetName: string;
  allocatedAmount: number;
  usedAmount: number;
  reservedAmount: number;
  isActive: boolean;
};

export type PurchaseRequest = {
  id: number;
  prNo: string;
  prDate: string;
  departmentId: number;
  requestUserId: number;
  budgetId: number | null;
  budgetYear: number;
  purchaseReason: string;
  totalAmount: number;
  status: string;
  revisionNo: number;
  createdAt: string;
  updatedAt: string;
};

export type PurchaseRequestDetail = {
  id: number;
  prId: number;
  assetCategoryId: number;
  assetTypeId: number;
  itemName: string;
  specification: string | null;
  quantity: number;
  unitId: number;
  estimatedPrice: number;
  totalPrice: number;
};

export type PrAttachment = {
  id: number;
  prId: number;
  fileName: string;
  filePath: string;
  uploadedAt: string;
};

export type PrApproval = {
  id: number;
  prId: number;
  approverId: number;
  level: number;
  action: string;
  comment: string | null;
  actionAt: string;
};

export type Rfq = {
  id: number;
  rfqNo: string;
  rfqDate: string;
  prId: number;
  dueDate: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type RfqDetail = {
  id: number;
  rfqId: number;
  prDetailId: number;
  itemName: string;
  quantity: number;
  specification: string | null;
};

export type RfqVendor = {
  id: number;
  rfqId: number;
  vendorId: number;
  sentAt: string | null;
  status: string;
};

export type Quotation = {
  id: number;
  quotationNo: string;
  quotationDate: string;
  rfqId: number;
  vendorId: number;
  currency: string;
  subTotal: number;
  vatAmount: number;
  grandTotal: number;
  validityDays: number | null;
  status: string;
  createdAt: string;
};

export type QuotationDetail = {
  id: number;
  quotationId: number;
  rfqDetailId: number;
  itemName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  brand: string | null;
  remark: string | null;
};

export type QuotationCompare = {
  id: number;
  rfqId: number;
  quotationId: number;
  scorePrice: number | null;
  scoreSpec: number | null;
  scoreDelivery: number | null;
  totalScore: number | null;
  remark: string | null;
  comparedAt: string;
};

export type VendorSelection = {
  id: number;
  rfqId: number;
  quotationId: number;
  vendorId: number;
  reason: string | null;
  selectedAt: string;
};

export type PurchaseOrder = {
  id: number;
  poNo: string;
  poDate: string;
  prId: number;
  quotationId: number | null;
  vendorId: number;
  deliveryDate: string | null;
  currency: string;
  subTotal: number;
  vatAmount: number;
  grandTotal: number;
  status: string;
  revisionNo: number;
  createdAt: string;
  updatedAt: string;
};

export type PurchaseOrderDetail = {
  id: number;
  poId: number;
  prDetailId: number | null;
  itemName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  receivedQty: number;
};

export type PoApproval = {
  id: number;
  poId: number;
  approverId: number;
  level: number;
  action: string;
  comment: string | null;
  actionAt: string;
};

export type PoAttachment = {
  id: number;
  poId: number;
  fileName: string;
  filePath: string;
  uploadedAt: string;
};

export type PoRevision = {
  id: number;
  poId: number;
  revisionNo: number;
  changeNote: string;
  changedAt: string;
  snapshot: string | null;
};

export type GoodsReceiving = {
  id: number;
  grNo: string;
  grDate: string;
  poId: number;
  vendorId: number;
  receiverUserId: number;
  status: string;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
};

export type GoodsReceivingDetail = {
  id: number;
  grId: number;
  poDetailId: number;
  itemName: string;
  orderQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
};

export type ReceivingInspection = {
  id: number;
  grId: number;
  grDetailId: number | null;
  result: string;
  reason: string | null;
  inspectedAt: string;
};

export type ReceivingAttachment = {
  id: number;
  grId: number;
  fileName: string;
  filePath: string;
  uploadedAt: string;
};

export type ReceivingSerial = {
  id: number;
  grDetailId: number;
  serialNo: string;
  assetCode: string | null;
  qrCode: string | null;
  status: string;
};

export type VendorInvoice = {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  poId: number;
  vendorId: number;
  subTotal: number;
  vatAmount: number;
  grandTotal: number;
  status: string;
  createdAt: string;
};

export type VendorInvoiceDetail = {
  id: number;
  invoiceId: number;
  poDetailId: number | null;
  itemName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
};

export type Payment = {
  id: number;
  paymentNo: string;
  paymentDate: string;
  invoiceId: number;
  amount: number;
  method: string | null;
  status: string;
  createdAt: string;
};

export type PaymentDetail = {
  id: number;
  paymentId: number;
  description: string;
  amount: number;
};

export type PaymentHistory = {
  id: number;
  paymentId: number;
  status: string;
  note: string | null;
  changedAt: string;
};

export type AuditLog = {
  id: number;
  entityType: string;
  entityId: number;
  action: string;
  userId: number | null;
  beforeData: string | null;
  afterData: string | null;
  createdAt: string;
};

export type DocumentSequence = {
  id: number;
  docType: string;
  year: number;
  lastNumber: number;
};

export type Database = {
  counters: Record<string, number>;
  categories: AssetCategory[];
  types: AssetType[];
  brands: AssetBrand[];
  units: AssetUnit[];
  vendors: Vendor[];
  departments: Department[];
  employees: Employee[];
  fiscalYears: FiscalYear[];
  budgets: Budget[];
  purchaseRequests: PurchaseRequest[];
  purchaseRequestDetails: PurchaseRequestDetail[];
  prAttachments: PrAttachment[];
  prApprovals: PrApproval[];
  rfqs: Rfq[];
  rfqDetails: RfqDetail[];
  rfqVendors: RfqVendor[];
  quotations: Quotation[];
  quotationDetails: QuotationDetail[];
  quotationCompares: QuotationCompare[];
  vendorSelections: VendorSelection[];
  purchaseOrders: PurchaseOrder[];
  purchaseOrderDetails: PurchaseOrderDetail[];
  poApprovals: PoApproval[];
  poAttachments: PoAttachment[];
  poRevisions: PoRevision[];
  goodsReceivings: GoodsReceiving[];
  goodsReceivingDetails: GoodsReceivingDetail[];
  receivingInspections: ReceivingInspection[];
  receivingAttachments: ReceivingAttachment[];
  receivingSerials: ReceivingSerial[];
  vendorInvoices: VendorInvoice[];
  vendorInvoiceDetails: VendorInvoiceDetail[];
  payments: Payment[];
  paymentDetails: PaymentDetail[];
  paymentHistories: PaymentHistory[];
  auditLogs: AuditLog[];
  documentSequences: DocumentSequence[];
};
