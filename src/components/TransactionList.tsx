import { Pencil, ReceiptText, Trash2 } from "lucide-react";
import type { TransactionDTO } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/format";

export default function TransactionList({
  transactions,
  deletingId,
  onEdit,
  onDelete,
}: {
  transactions: TransactionDTO[];
  deletingId: string | null;
  onEdit: (tx: TransactionDTO) => void;
  onDelete: (tx: TransactionDTO) => void;
}) {
  if (!transactions.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] text-ink-soft/60">
          <ReceiptText className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-ink">Belum ada transaksi</p>
        <p className="max-w-[250px] text-xs leading-relaxed text-ink-soft">
          Transaksi yang kamu tambahkan akan muncul di sini.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-white/5">
      {transactions.map((tx) => {
        const isIncome = tx.type === "INCOME";
        const color = tx.category?.color ?? "#94a3b8";
        const title = tx.note || tx.category?.name || "Tanpa kategori";
        const subtitle = tx.note
          ? (tx.category?.name ?? "Tanpa kategori")
          : "Tanpa catatan";

        return (
          <li
            key={tx.id}
            className="group flex items-center gap-3 py-3.5 transition-colors hover:bg-white/[0.025]"
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
              style={{ backgroundColor: `${color}26`, color }}
            >
              {title.charAt(0).toUpperCase()}
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{title}</p>
              <p className="truncate text-xs text-ink-soft">
                {subtitle}
                <span className="text-ink-soft/55"> · {formatDate(tx.date)}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <span
                className={`whitespace-nowrap text-sm font-bold tabular-nums ${
                  isIncome ? "text-leaf" : "text-clay"
                }`}
              >
                {isIncome ? "+" : "−"} {formatCurrency(tx.amount)}
              </span>

              <div className="ml-1 flex items-center gap-0.5 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => onEdit(tx)}
                  aria-label={`Edit ${title}`}
                  className="rounded-lg p-1.5 text-ink-soft/60 transition hover:bg-leaf-soft hover:text-leaf"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(tx)}
                  disabled={deletingId === tx.id}
                  aria-label={`Hapus ${title}`}
                  className="rounded-lg p-1.5 text-ink-soft/60 transition hover:bg-clay-soft hover:text-clay disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
