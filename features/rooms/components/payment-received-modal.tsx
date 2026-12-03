"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Payment } from "@/features/portfolio/portfolio.types";
import { paymentReceivedDate } from "@/features/portfolio/payment-dates";
import { BrazilianDateField } from "./brazilian-date-field";
import { ApiError } from "@/lib/api.client";

export function PaymentReceivedModal({ payment, onClose, onConfirm }: {
  payment: Payment;
  onClose: () => void;
  onConfirm: (id: string, receivedDate: string) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [today] = useState(() => paymentReceivedDate({ paidAt: new Date().toISOString() })!);
  const [receivedDate, setReceivedDate] = useState(() => paymentReceivedDate(payment) ?? today);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!receivedDate || receivedDate > today) {
      setError("Escolha a data em que recebeu. Ela não pode estar no futuro."); return;
    }
    setSaving(true); setError(null);
    try { await onConfirm(payment.id, receivedDate); onClose(); }
    catch (cause) { setError(cause instanceof ApiError ? cause.message : "Não foi possível registrar o recebimento. Confira sua conexão e tente novamente."); }
    finally { setSaving(false); }
  }

  return <dialog ref={dialog} aria-labelledby="payment-received-title" onCancel={event => { if (saving) event.preventDefault(); else onClose(); }} className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md overflow-visible rounded-3xl bg-white p-6 text-[#202126] shadow-xl backdrop:bg-black/45">
    <div className="flex items-start justify-between gap-4">
      <div><h2 id="payment-received-title" className="text-xl font-semibold">Confirmar recebimento</h2><p className="mt-2 break-words text-sm text-[#66635d]">{payment.description}</p></div>
      <button aria-label="Fechar recebimento" type="button" disabled={saving} onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#66635d] hover:bg-[#f3f1ec] focus-visible:outline-2 disabled:opacity-40"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
    </div>
    <p className="mt-4 text-2xl font-semibold tabular-nums">{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(payment.amount)}</p>
    <form onSubmit={submit} className="mt-5">
      <fieldset disabled={saving} className="min-w-0">
        <BrazilianDateField label="Data do recebimento" name="receivedDate" value={receivedDate} onChange={setReceivedDate} required />
      </fieldset>
      <p className="mt-3 text-xs leading-5 text-[#66635d]">Informe quando o dinheiro entrou, mesmo que esteja registrando depois. O valor será contado nesse mês. A data do projeto e o vencimento continuam iguais.</p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" disabled={saving} onClick={onClose} className="rounded-xl border border-[#e8e5df] px-4 py-2.5 text-sm font-medium hover:bg-[#f8f8f6] disabled:opacity-50">Cancelar</button>
        <button type="submit" disabled={saving || !receivedDate} className="rounded-xl bg-[#202126] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3d3e44] disabled:opacity-50">{saving ? "Salvando…" : "Salvar recebimento"}</button>
      </div>
    </form>
  </dialog>;
}
