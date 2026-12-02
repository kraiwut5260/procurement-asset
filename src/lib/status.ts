export const PR_STATUS = ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED"] as const;
export const RFQ_STATUS = ["DRAFT", "SENT", "CLOSED", "CANCELLED"] as const;
export const QUOTATION_STATUS = ["RECEIVED", "SELECTED", "REJECTED"] as const;
export const PO_STATUS = [
  "DRAFT",
  "PENDING",
  "APPROVED",
  "SENT",
  "PARTIAL",
  "COMPLETED",
  "CANCELLED",
] as const;
export const GR_STATUS = ["DRAFT", "INSPECTING", "PARTIAL", "ACCEPTED", "REJECTED"] as const;

export function statusTone(status: string): "neutral" | "info" | "success" | "warning" | "danger" {
  switch (status) {
    case "APPROVED":
    case "ACCEPTED":
    case "SELECTED":
    case "COMPLETED":
    case "PAID":
    case "SENT":
    case "REGISTERED":
    case "HANDED_OFF":
    case "VERIFIED":
      return "success";
    case "SUBMITTED":
    case "PENDING":
    case "INSPECTING":
    case "PROCESSING":
    case "RECEIVED":
      return "info";
    case "PARTIAL":
    case "DRAFT":
      return "warning";
    case "REJECTED":
    case "CANCELLED":
    case "FAILED":
      return "danger";
    default:
      return "neutral";
  }
}

export function formatMoney(n: number) {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatDate(d: string | Date | null | undefined) {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
