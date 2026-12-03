const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const file = path.join(__dirname, "../features/portfolio/payment-dates.ts");
const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const scope = { exports: {}, Intl, Date };
vm.runInNewContext(compiled, scope, { filename: file });
const { paymentPeriodDate, paymentReceivedDate, receivedInMonth } = scope.exports;

const payment = { status: "PAID", dueDate: "2026-12-14", paidAt: "2026-11-30T18:00:00Z", amount: 382.5 };

test("December bill received in November belongs to November receipts and list", () => {
  assert.equal(paymentPeriodDate(payment), "2026-11-30");
  assert.equal(receivedInMonth([payment], "2026-11"), 382.5);
  assert.equal(receivedInMonth([payment], "2026-12"), 0);
});

test("receipt close to midnight uses the Brazilian date instead of the UTC month", () => {
  const atMonthBoundary = { ...payment, paidAt: "2026-12-01T01:30:00Z" };
  assert.equal(paymentReceivedDate(atMonthBoundary), "2026-11-30");
  assert.equal(receivedInMonth([atMonthBoundary], "2026-11"), 382.5);
});

test("pending charges remain in their due month and are excluded from receipts", () => {
  const pending = { ...payment, status: "PENDING", paidAt: null };
  assert.equal(paymentPeriodDate(pending), "2026-12-14");
  assert.equal(receivedInMonth([pending], "2026-12"), 0);
});

test("late payment belongs to the actual receipt month", () => {
  const late = { ...payment, dueDate: "2026-11-14", paidAt: "2026-12-03T15:00:00Z" };
  assert.equal(receivedInMonth([late], "2026-11"), 0);
  assert.equal(receivedInMonth([late], "2026-12"), 382.5);
});

test("date-only receipts and legacy records without receipt timestamps are supported", () => {
  assert.equal(paymentReceivedDate({ paidAt: "2026-11-30" }), "2026-11-30");
  assert.equal(paymentPeriodDate({ ...payment, paidAt: null }), "2026-12-14");
  assert.equal(paymentPeriodDate({ ...payment, paidAt: "invalid" }), "2026-12-14");
});
