import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import type { CategoryDTO, TransactionDTO, TxTypeValue } from "@/lib/types";
import { toDateInput } from "@/lib/format";
import { api, ApiError } from "@/lib/api";

export default function TransactionModal({
  open,
  onClose,
  categories,
  editing,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  categories: CategoryDTO[];
  editing: TransactionDTO | null;
  onSaved: () => void;
}) {
  const [type, setType] = useState<TxTypeValue>("EXPENSE");
  const [amountDigits, setAmountDigits] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);

  const filteredCategories = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type],
  );

  useEffect(() => {
    if (!open) return;

    if (editing) {
      setType(editing.type);
      setAmountDigits(String(Math.round(editing.amount)));
      setNote(editing.note ?? "");
      setDate(toDateInput(editing.date));
      setCategoryId(editing.categoryId ?? "");
    } else {
      setType("EXPENSE");
      setAmountDigits("");
      setNote("");
      setDate(toDateInput(new Date()));
      const first = categories.find((category) => category.type === "EXPENSE");
      setCategoryId(first?.id ?? "");
    }
    setError(null);
    setSaving(false);

    const timer = window.setTimeout(() => amountRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [open, editing, categories]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const amountNumber = amountDigits ? Number(amountDigits) : 0;
  const amountDisplay = amountDigits
    ? new Intl.NumberFormat("id-ID").format(amountNumber)
    : "";

  function changeType(next: TxTypeValue) {
    setType(next);
    const first = categories.find((category) => category.type === next);
    setCategoryId(first?.id ?? "");
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!amountNumber || amountNumber <= 0) {
      setError("Masukkan nominal yang valid.");
      return;
    }

    setSaving(true);
    try {
      await api(
        editing ? `/api/transactions/${editing.id}` : "/api/transactions",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify({
            amount: amountNumber,
            type,
            note: note.trim() || null,
            date,
            categoryId: categoryId || null,
          }),
        },
      );

      onSaved();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Gagal menyimpan transaksi.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Tutup dialog"
        onClick={onClose}
        className="animate-fade absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-modal-title"
        className="glass-strong animate-sheet relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] p-6 shadow-2xl sm:rounded-[28px]"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-leaf">
              {editing ? "Perbarui catatan" : "Catatan baru"}
            </p>
            <h2
              id="transaction-modal-title"
              className="mt-1 font-display text-2xl tracking-tight text-ink"
            >
              {editing ? "Edit transaksi" : "Tambah transaksi"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-1.5 text-ink-soft transition hover:bg-white/5 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1">
            <button
              type="button"
              onClick={() => changeType("EXPENSE")}
              aria-pressed={type === "EXPENSE"}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                type === "EXPENSE"
                  ? "bg-white/10 text-clay shadow-sm ring-1 ring-white/10"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => changeType("INCOME")}
              aria-pressed={type === "INCOME"}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                type === "INCOME"
                  ? "bg-white/10 text-leaf shadow-sm ring-1 ring-white/10"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              Pemasukan
            </button>
          </div>

          <div>
            <label
              htmlFor="transaction-amount"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Nominal
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-line bg-black/30 px-4 py-3 transition focus-within:border-leaf/60 focus-within:ring-4 focus-within:ring-leaf/10">
              <span className="text-sm font-semibold text-ink-soft">Rp</span>
              <input
                id="transaction-amount"
                ref={amountRef}
                inputMode="numeric"
                value={amountDisplay}
                onChange={(event) =>
                  setAmountDigits(
                    event.target.value.replace(/\D/g, "").slice(0, 15),
                  )
                }
                placeholder="0"
                className="w-full bg-transparent font-display text-2xl font-medium tracking-tight text-ink outline-none placeholder:text-ink-soft/35"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="transaction-category"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Kategori
              </label>
              <select
                id="transaction-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="w-full rounded-xl border border-line bg-black/30 px-3 py-2.5 text-sm text-ink outline-none transition focus:border-leaf focus:ring-4 focus:ring-leaf/10"
              >
                <option value="">Tanpa kategori</option>
                {filteredCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="transaction-date"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Tanggal
              </label>
              <input
                id="transaction-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
                className="w-full rounded-xl border border-line bg-black/30 px-3 py-2.5 text-sm text-ink outline-none transition focus:border-leaf focus:ring-4 focus:ring-leaf/10"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="transaction-note"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Catatan <span className="text-ink-soft/70">(opsional)</span>
            </label>
            <input
              id="transaction-note"
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Misal: makan siang di kantin"
              maxLength={200}
              className="w-full rounded-xl border border-line bg-black/30 px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink-soft/45 focus:border-leaf focus:ring-4 focus:ring-leaf/10"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-clay/30 bg-clay-soft px-4 py-3 text-sm text-clay"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-line bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-white/[0.06]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl grad-primary px-4 py-2.5 text-sm font-extrabold transition active:scale-[0.99] disabled:opacity-70"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
