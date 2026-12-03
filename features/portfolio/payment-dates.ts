import type { Payment } from "./portfolio.types";

const paymentDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
});

export function paymentReceivedDate(payment: Pick<Payment, "paidAt">): string | null {
  if (!payment.paidAt) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(payment.paidAt)) return payment.paidAt;
  const date = new Date(payment.paidAt);
  if (Number.isNaN(date.getTime())) return null;
  const parts = paymentDateFormatter.formatToParts(date);
  return ["year", "month", "day"].map(type => parts.find(part => part.type === type)?.value).join("-");
}

// Older paid records without a receipt timestamp retain their due-date fallback.
export function paymentPeriodDate(payment: Pick<Payment, "status" | "paidAt" | "dueDate">): string {
  return payment.status === "PAID" ? paymentReceivedDate(payment) ?? payment.dueDate : payment.dueDate;
}

export function receivedInMonth(payments: Payment[], month: string): number {
  return payments.filter(payment => payment.status === "PAID" && paymentPeriodDate(payment).startsWith(`${month}-`))
    .reduce((sum, payment) => sum + Number(payment.amount), 0);
}
