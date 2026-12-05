import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  ReceiptText,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type {
  CategoryDTO,
  Stats,
  TransactionDTO,
  UserDTO,
} from "@/lib/types";
import {
  formatCurrency,
  greeting,
  monthKeyOf,
  monthLabel,
  todayLabel,
} from "@/lib/format";
import TransactionList from "./TransactionList";
import TransactionModal from "./TransactionModal";
import ConfirmDialog from "./ConfirmDialog";

const ExpenseDonut = lazy(() => import("./ExpenseDonut"));
const MonthlyBars = lazy(() => import("./MonthlyBars"));

type TypeFilter = "ALL" | "INCOME" | "EXPENSE";

const NAV_ITEMS = [
  { href: "#ringkasan", label: "Ringkasan", icon: LayoutDashboard },
  { href: "#statistik", label: "Statistik", icon: BarChart3 },
  { href: "#transaksi", label: "Transaksi", icon: ReceiptText },
];

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<Stats | null>(null);
  const [transactions, setTransactions] = useState<TransactionDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [monthFilter, setMonthFilter] = useState("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TransactionDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [txData, statsData, categoryData] = await Promise.all([
        api<{ transactions: TransactionDTO[] }>("/api/transactions"),
        api<Stats>("/api/stats"),
        api<{ categories: CategoryDTO[] }>("/api/categories"),
      ]);

      setTransactions(txData.transactions);
      setStats(statsData);
      setCategories(categoryData.categories);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logout();
        navigate("/login", { replace: true });
        return;
      }
      setError("Gagal memuat data. Coba muat ulang halaman.");
    } finally {
      setInitialLoading(false);
    }
  }, [logout, navigate]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) set.add(monthKeyOf(tx.date));
    if (stats) for (const item of stats.monthly) set.add(item.month);
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions, stats]);

  const visibleTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== "ALL" && tx.type !== typeFilter) return false;
      if (monthFilter && monthKeyOf(tx.date) !== monthFilter) return false;
      if (term) {
        const haystack = `${tx.note ?? ""} ${tx.category?.name ?? ""}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, monthFilter, search]);

  const totals = stats?.totals ?? { income: 0, expense: 0, balance: 0 };
  const topCategory = stats?.byCategory[0];
  const expenseRatio =
    totals.income > 0
      ? Math.min(100, (totals.expense / totals.income) * 100)
      : totals.expense > 0
        ? 100
        : 0;
  const avgPerTx =
    stats && stats.transactionCount > 0
      ? totals.expense / stats.transactionCount
      : 0;

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(tx: TransactionDTO) {
    setEditing(tx);
    setModalOpen(true);
  }

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    navigate("/login", { replace: true });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`/api/transactions/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Gagal menghapus transaksi.",
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  if (!user) return null;

  const firstName = user.name.split(" ")[0];

  return (
    <div className="min-h-dvh bg-paper">
      <Sidebar user={user} onLogout={handleLogout} loggingOut={loggingOut} />

      <div className="lg:pl-72">
        <MobileHeader
          user={user}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />

        <main
          id="ringkasan"
          className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-10"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-ink-soft/80">
                <CalendarDays className="h-4 w-4" />
                {todayLabel()}
              </p>
              <h1 className="mt-2 font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">
                {greeting()}, {firstName}.
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-ink-soft">
                Ini ringkasan keuanganmu. Semua pemasukan dan pengeluaran ada di
                satu tempat.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="flex items-center justify-center gap-2 rounded-xl bg-moss px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-moss/20 transition hover:bg-moss-deep"
            >
              <Plus className="h-4 w-4" />
              Tambah transaksi
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-clay/25 bg-clay-soft px-4 py-3 text-sm text-clay"
            >
              {error}
            </div>
          )}

          {initialLoading ? (
            <DashboardSkeleton />
          ) : (
            <>
              <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-moss via-moss to-moss-deep p-6 text-paper shadow-xl shadow-moss/15 sm:col-span-2 xl:col-span-1">
                  <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
                  <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-leaf/25 blur-2xl" />
                  <div className="relative">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-paper/70">Saldo saat ini</span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                        <Wallet className="h-4 w-4 text-paper" />
                      </span>
                    </div>
                    <p className="mt-4 font-display text-4xl tracking-tight">
                      {formatCurrency(totals.balance)}
                    </p>
                    <div className="mt-4 flex items-center gap-2 text-xs text-paper/70">
                      <span className="rounded-full bg-white/10 px-2.5 py-1 font-medium">
                        {stats?.transactionCount ?? 0} transaksi
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-1 font-medium">
                        {stats?.categoryCount ?? 0} kategori
                      </span>
                    </div>
                  </div>
                </div>

                <SummaryCard
                  label="Total pemasukan"
                  value={formatCurrency(totals.income)}
                  hint="Uang yang masuk"
                  tone="income"
                />
                <SummaryCard
                  label="Total pengeluaran"
                  value={formatCurrency(totals.expense)}
                  hint="Uang yang keluar"
                  tone="expense"
                />
              </section>

              <div
                id="statistik"
                className="mt-6 grid scroll-mt-24 gap-6 lg:grid-cols-5"
              >
                <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6 lg:col-span-3">
                  <div className="mb-5 flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl tracking-tight text-ink">
                        Pengeluaran per kategori
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        Ke mana uangmu paling banyak pergi
                      </p>
                    </div>
                    <span className="hidden rounded-full bg-paper-deep px-3 py-1 text-[11px] font-medium text-ink-soft sm:inline">
                      {stats?.byCategory.length ?? 0} kategori
                    </span>
                  </div>
                  <Suspense fallback={<ChartSkeleton />}>
                    <ExpenseDonut
                      data={stats?.byCategory ?? []}
                      total={totals.expense}
                    />
                  </Suspense>
                </section>

                <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6 lg:col-span-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-leaf-soft text-leaf">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-display text-xl tracking-tight text-ink">
                        Insight cepat
                      </h2>
                      <p className="text-xs text-ink-soft">
                        Ringkasan pola pengeluaran
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="rounded-2xl bg-paper/70 p-4">
                      <p className="text-xs text-ink-soft">Kategori terbesar</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: topCategory?.color ?? "#cbd5e1",
                          }}
                        />
                        <span className="text-sm font-semibold text-ink">
                          {topCategory?.name ?? "Belum ada data"}
                        </span>
                        {topCategory && (
                          <span className="ml-auto text-sm font-semibold tabular-nums text-ink">
                            {formatCurrency(topCategory.total)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-paper/70 p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-ink-soft">
                          Rata-rata per transaksi
                        </p>
                        <TrendingDown className="h-4 w-4 text-ink-soft/50" />
                      </div>
                      <p className="mt-1.5 font-display text-xl tracking-tight text-ink">
                        {formatCurrency(avgPerTx)}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-paper/70 p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-ink-soft">
                          Pengeluaran vs pemasukan
                        </span>
                        <span className="font-semibold text-ink">
                          {expenseRatio.toFixed(0)}%
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-paper-deep">
                        <div
                          className={`h-full rounded-full transition-all ${
                            expenseRatio > 80 ? "bg-clay" : "bg-leaf"
                          }`}
                          style={{ width: `${Math.max(expenseRatio, 2)}%` }}
                        />
                      </div>
                      <p className="mt-2 text-[11px] text-ink-soft/80">
                        {expenseRatio > 80
                          ? "Pengeluaranmu mendekati pemasukan. Waspadai."
                          : "Arus kas masih sehat. Pertahankan."}
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              <section className="mt-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl tracking-tight text-ink">
                      Arus kas 6 bulan
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      Pemasukan dan pengeluaran per bulan
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-ink-soft">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-leaf" />
                      Pemasukan
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-clay" />
                      Pengeluaran
                    </span>
                  </div>
                </div>
                <Suspense fallback={<ChartSkeleton />}>
                  <MonthlyBars data={stats?.monthly ?? []} />
                </Suspense>
              </section>

              <section
                id="transaksi"
                className="mt-6 scroll-mt-24 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-paper-deep text-ink-soft">
                      <ReceiptText className="h-4 w-4" />
                    </span>
                    <h2 className="font-display text-xl tracking-tight text-ink">
                      Transaksi
                    </h2>
                    <span className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
                      {visibleTransactions.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={openCreate}
                    className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-paper-deep hover:text-ink"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah
                  </button>
                </div>

                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-paper-deep p-1 sm:w-auto">
                    {(
                      [
                        ["ALL", "Semua"],
                        ["INCOME", "Masuk"],
                        ["EXPENSE", "Keluar"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setTypeFilter(value)}
                        aria-pressed={typeFilter === value}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          typeFilter === value
                            ? "bg-surface text-ink shadow-sm"
                            : "text-ink-soft hover:text-ink"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={monthFilter}
                    onChange={(event) => setMonthFilter(event.target.value)}
                    aria-label="Filter bulan"
                    className="rounded-xl border border-line bg-surface px-3 py-2 text-xs font-medium text-ink outline-none transition focus:border-leaf focus:ring-4 focus:ring-leaf/10"
                  >
                    <option value="">Semua bulan</option>
                    {monthOptions.map((month) => (
                      <option key={month} value={month}>
                        {monthLabel(month)}
                      </option>
                    ))}
                  </select>

                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft/60" />
                    <input
                      type="text"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Cari catatan atau kategori..."
                      className="w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink outline-none transition placeholder:text-ink-soft/45 focus:border-leaf focus:ring-4 focus:ring-leaf/10"
                    />
                  </div>
                </div>

                <div className="mt-2">
                  <TransactionList
                    transactions={visibleTransactions}
                    deletingId={deleting ? (deleteTarget?.id ?? null) : null}
                    onEdit={openEdit}
                    onDelete={setDeleteTarget}
                  />
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        editing={editing}
        onSaved={() => void loadAll()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus transaksi ini?"
        description={`"${
          deleteTarget?.note || deleteTarget?.category?.name || "Transaksi"
        }" akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

function Sidebar({
  user,
  onLogout,
  loggingOut,
}: {
  user: UserDTO;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col bg-moss-deep p-6 text-paper lg:flex">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-paper/10 ring-1 ring-white/15">
          <Wallet className="h-6 w-6 text-paper" />
        </div>
        <div>
          <p className="text-lg font-semibold tracking-tight">Duitku</p>
          <p className="text-xs text-paper/50">Catatan keuangan</p>
        </div>
      </div>

      <nav className="mt-10 space-y-1" aria-label="Navigasi utama">
        {NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-paper/65 transition hover:bg-white/[0.06] hover:text-paper"
          >
            <item.icon className="h-[18px] w-[18px] text-paper/50 transition group-hover:text-paper" />
            {item.label}
          </a>
        ))}
      </nav>

      <div className="mt-auto space-y-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-paper/45">
            Catatan kecil
          </p>
          <p className="mt-2 text-xs leading-relaxed text-paper/65">
            Catat pengeluaran sekecil apa pun. Pola kecil yang konsisten lebih
            berguna daripada laporan besar sesekali.
          </p>
        </div>

        <div className="rounded-2xl bg-white/[0.05] p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-sm font-bold text-moss-deep">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-paper">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-paper/45">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              disabled={loggingOut}
              aria-label="Keluar"
              className="rounded-lg p-2 text-paper/55 transition hover:bg-white/10 hover:text-paper disabled:opacity-60"
            >
              {loggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

function MobileHeader({
  user,
  onLogout,
  loggingOut,
}: {
  user: UserDTO;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/90 backdrop-blur lg:hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-moss-deep">
            <Wallet className="h-5 w-5 text-paper" />
          </div>
          <span className="text-base font-semibold tracking-tight text-ink">
            Duitku
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-moss text-xs font-bold text-paper">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            aria-label="Keluar"
            className="rounded-lg border border-line bg-surface p-2 text-ink-soft transition hover:text-ink disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
      <nav
        className="flex gap-1 overflow-x-auto px-4 pb-2"
        aria-label="Navigasi bagian"
      >
        {NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink"
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: "income" | "expense";
}) {
  const isIncome = tone === "income";
  return (
    <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-ink-soft">{label}</span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
            isIncome ? "bg-leaf-soft text-leaf" : "bg-clay-soft text-clay"
          }`}
        >
          {isIncome ? (
            <TrendingUp className="h-4 w-4" />
          ) : (
            <TrendingDown className="h-4 w-4" />
          )}
        </span>
      </div>
      <p className="mt-3 font-display text-3xl tracking-tight text-ink">
        {value}
      </p>
      <p
        className={`mt-1.5 flex items-center gap-1 text-xs font-medium ${
          isIncome ? "text-leaf" : "text-clay"
        }`}
      >
        {isIncome ? (
          <ArrowUpRight className="h-3.5 w-3.5" />
        ) : (
          <ArrowDownRight className="h-3.5 w-3.5" />
        )}
        {hint}
      </p>
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="h-56 animate-pulse rounded-2xl bg-paper-deep/70" />
  );
}

function DashboardSkeleton() {  return (
    <div className="mt-7 animate-pulse space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="h-44 rounded-3xl bg-paper-deep sm:col-span-2 xl:col-span-1" />
        <div className="h-44 rounded-3xl bg-paper-deep" />
        <div className="h-44 rounded-3xl bg-paper-deep" />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="h-72 rounded-3xl bg-paper-deep lg:col-span-3" />
        <div className="h-72 rounded-3xl bg-paper-deep lg:col-span-2" />
      </div>
      <div className="h-72 rounded-3xl bg-paper-deep" />
    </div>
  );
}
