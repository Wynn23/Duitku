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
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UserRound,
  Wallet,
  X,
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

const SECTIONS = [
  { id: "ringkasan", label: "Ringkasan", icon: LayoutDashboard },
  { id: "statistik", label: "Statistik", icon: BarChart3 },
  { id: "transaksi", label: "Transaksi", icon: ReceiptText },
] as const;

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
  const [accountOpen, setAccountOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("ringkasan");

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

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActiveSection(visible[0].target.id);
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: [0.01, 0.2, 0.5] },
    );

    for (const section of SECTIONS) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [initialLoading]);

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

  function goSection(id: string) {
    setActiveSection(id);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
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
    <div className="relative min-h-dvh">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-leaf/14 blur-[110px]" />
        <div className="absolute -left-24 top-40 h-64 w-64 rounded-full bg-gold/10 blur-[110px]" />
      </div>

      <Sidebar
        user={user}
        active={activeSection}
        onNavigate={goSection}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <div className="lg:pl-72">
        <MobileTopBar
          user={user}
          onOpenAccount={() => setAccountOpen(true)}
        />

        <main className="mx-auto max-w-6xl px-4 pb-32 pt-4 sm:px-6 lg:px-10 lg:pb-16 lg:pt-8">
          <header id="ringkasan" className="scroll-mt-24">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft/80">
                  <CalendarDays className="h-4 w-4" />
                  {todayLabel()}
                </p>
                <h1 className="mt-2 font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">
                  {greeting()}, <span className="text-gradient">{firstName}</span>.
                </h1>
                <p className="mt-1.5 max-w-xl text-sm text-ink-soft">
                  Ini ringkasan keuanganmu. Semua pemasukan dan pengeluaran ada
                  di satu tempat.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreate}
                className="hidden items-center justify-center gap-2 rounded-xl grad-primary px-5 py-3 text-sm font-extrabold transition active:scale-[0.98] sm:flex"
              >
                <Plus className="h-4 w-4" />
                Tambah transaksi
              </button>
            </div>
          </header>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-clay/30 bg-clay-soft px-4 py-3 text-sm text-clay animate-pop"
            >
              {error}
            </div>
          )}

          {initialLoading ? (
            <DashboardSkeleton />
          ) : (
            <>
              <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 stagger">
                <div className="aurora-hero relative overflow-hidden rounded-[26px] p-6 sm:col-span-2 xl:col-span-1">
                  <div className="grain absolute inset-0" aria-hidden="true" />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-ink-soft">Saldo saat ini</span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl chip text-leaf">
                        <Wallet className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-4 font-display text-[2.1rem] leading-none tracking-tight text-ink">
                      {formatCurrency(totals.balance)}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-ink-soft">
                      <span className="rounded-full bg-white/8 px-2.5 py-1 font-medium ring-1 ring-white/10">
                        {stats?.transactionCount ?? 0} transaksi
                      </span>
                      <span className="rounded-full bg-white/8 px-2.5 py-1 font-medium ring-1 ring-white/10">
                        {stats?.categoryCount ?? 0} kategori
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-2.5">
                        <p className="flex items-center gap-1 text-[10.5px] text-ink-soft">
                          <ArrowUpRight className="h-3 w-3 text-leaf" /> Masuk
                        </p>
                        <p className="mt-0.5 truncate font-semibold tabular-nums text-leaf">
                          {formatCurrency(totals.income)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-2.5">
                        <p className="flex items-center gap-1 text-[10.5px] text-ink-soft">
                          <ArrowDownRight className="h-3 w-3 text-clay" /> Keluar
                        </p>
                        <p className="mt-0.5 truncate font-semibold tabular-nums text-clay">
                          {formatCurrency(totals.expense)}
                        </p>
                      </div>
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
                <section className="glass rounded-3xl p-5 sm:p-6 lg:col-span-3">
                  <div className="mb-5 flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl tracking-tight text-ink">
                        Pengeluaran per kategori
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        Ke mana uangmu paling banyak pergi
                      </p>
                    </div>
                    <span className="hidden rounded-full chip px-3 py-1 text-[11px] font-medium text-ink-soft sm:inline">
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

                <section className="glass rounded-3xl p-5 sm:p-6 lg:col-span-2">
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
                    <div className="rounded-2xl bg-black/20 p-4 ring-1 ring-white/5">
                      <p className="text-xs text-ink-soft">Kategori terbesar</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: topCategory?.color ?? "#64748b",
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

                    <div className="rounded-2xl bg-black/20 p-4 ring-1 ring-white/5">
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

                    <div className="rounded-2xl bg-black/20 p-4 ring-1 ring-white/5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-ink-soft">
                          Pengeluaran vs pemasukan
                        </span>
                        <span className="font-semibold text-ink">
                          {expenseRatio.toFixed(0)}%
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/8">
                        <div
                          className={`h-full rounded-full transition-all ${
                            expenseRatio > 80
                              ? "bg-gradient-to-r from-clay/80 to-clay"
                              : "bg-gradient-to-r from-leaf/70 to-leaf"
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

              <section className="glass mt-6 rounded-3xl p-5 sm:p-6">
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
                className="glass mt-6 scroll-mt-24 rounded-3xl p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-ink-soft">
                      <ReceiptText className="h-4 w-4" />
                    </span>
                    <h2 className="font-display text-xl tracking-tight text-ink">
                      Transaksi
                    </h2>
                    <span className="rounded-full chip px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
                      {visibleTransactions.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={openCreate}
                    className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-leaf/40 hover:bg-white/5 hover:text-ink"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah
                  </button>
                </div>

                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/30 p-1 sm:w-auto">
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
                            ? "bg-white/10 text-ink shadow-sm ring-1 ring-white/10"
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
                    className="rounded-xl border border-line bg-black/30 px-3 py-2 text-xs font-medium text-ink outline-none transition focus:border-leaf focus:ring-4 focus:ring-leaf/10"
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
                      className="w-full rounded-xl border border-line bg-black/30 py-2 pl-9 pr-3 text-xs text-ink outline-none transition placeholder:text-ink-soft/45 focus:border-leaf focus:ring-4 focus:ring-leaf/10"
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

      <MobileBottomNav
        active={activeSection}
        onNavigate={goSection}
        onAdd={openCreate}
        onAccount={() => setAccountOpen(true)}
      />

      <AccountSheet
        open={accountOpen}
        user={user}
        loggingOut={loggingOut}
        onClose={() => setAccountOpen(false)}
        onLogout={handleLogout}
      />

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
  active,
  onNavigate,
  onLogout,
  loggingOut,
}: {
  user: UserDTO;
  active: string;
  onNavigate: (id: string) => void;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-white/5 bg-moss-deep/80 p-6 backdrop-blur-xl lg:flex">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl grad-primary">
          <Wallet className="h-6 w-6 text-[#04140d]" />
        </div>
        <div>
          <p className="text-lg font-bold tracking-tight text-ink">Duitku</p>
          <p className="text-xs text-ink-soft">Catatan keuangan</p>
        </div>
      </div>

      <nav className="mt-9 space-y-1" aria-label="Navigasi utama">
        {SECTIONS.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? "nav-active"
                  : "text-ink-soft hover:bg-white/[0.05] hover:text-ink"
              }`}
            >
              <item.icon className="h-[18px] w-[18px]" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-4">
        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft/70">
            Catatan kecil
          </p>
          <p className="mt-2 text-xs leading-relaxed text-ink-soft">
            Catat pengeluaran sekecil apa pun. Pola kecil yang konsisten lebih
            berguna daripada laporan besar sesekali.
          </p>
        </div>

        <div className="rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-leaf to-moss text-sm font-bold text-[#04140d]">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-ink-soft">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              disabled={loggingOut}
              aria-label="Keluar"
              className="rounded-lg p-2 text-ink-soft transition hover:bg-white/10 hover:text-ink disabled:opacity-60"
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

function MobileTopBar({
  user,
  onOpenAccount,
}: {
  user: UserDTO;
  onOpenAccount: () => void;
}) {
  return (
    <header className="safe-top sticky top-0 z-30 border-b border-white/5 bg-paper/70 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl grad-primary">
            <Wallet className="h-5 w-5 text-[#04140d]" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight text-ink">Duitku</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-soft">
              Keuangan pribadi
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAccount}
          aria-label="Buka akun"
          className="press flex h-10 items-center gap-2 rounded-full border border-white/8 bg-white/[0.04] pl-1 pr-3 hover:bg-white/[0.07]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-leaf to-moss text-xs font-bold text-[#04140d]">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <span className="max-w-[110px] truncate text-xs font-semibold text-ink">
            {user.name.split(" ")[0]}
          </span>
        </button>
      </div>
    </header>
  );
}

function MobileBottomNav({
  active,
  onNavigate,
  onAdd,
  onAccount,
}: {
  active: string;
  onNavigate: (id: string) => void;
  onAdd: () => void;
  onAccount: () => void;
}) {
  const left = SECTIONS.slice(0, 2);
  const right = SECTIONS.slice(2);

  return (
    <nav
      aria-label="Navigasi utama"
      className="safe-bottom nav-glass fixed inset-x-0 bottom-0 z-40 lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-2 pb-1 pt-1.5">
        {left.map((item) => (
          <NavButton
            key={item.id}
            item={item}
            active={active === item.id}
            onClick={() => onNavigate(item.id)}
          />
        ))}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onAdd}
            aria-label="Tambah transaksi"
            className="press -mt-7 flex h-14 w-14 items-center justify-center rounded-full grad-primary shadow-lg ring-4 ring-paper"
          >
            <Plus className="h-6 w-6" />
          </button>
        </div>

        {right.map((item) => (
          <NavButton
            key={item.id}
            item={item}
            active={active === item.id}
            onClick={() => onNavigate(item.id)}
          />
        ))}

        <button
          type="button"
          onClick={onAccount}
          aria-label="Akun dan keluar"
          className="press flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 text-ink-soft"
        >
          <span className="flex h-8 w-11 items-center justify-center rounded-full">
            <UserRound className="h-5 w-5" />
          </span>
          <span className="text-[10px] font-semibold tracking-tight">Akun</span>
        </button>
      </div>
    </nav>
  );
}

function NavButton({
  item,
  active,
  onClick,
}: {
  item: (typeof SECTIONS)[number];
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`press flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 ${
        active ? "text-leaf" : "text-ink-soft"
      }`}
    >
      <span
        className={`flex h-8 w-11 items-center justify-center rounded-full transition-all duration-200 ${
          active ? "nav-active" : ""
        }`}
      >
        <item.icon className="h-5 w-5" />
      </span>
      <span className="text-[10px] font-semibold tracking-tight">
        {item.label}
      </span>
    </button>
  );
}

function AccountSheet({
  open,
  user,
  loggingOut,
  onClose,
  onLogout,
}: {
  open: boolean;
  user: UserDTO;
  loggingOut: boolean;
  onClose: () => void;
  onLogout: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:hidden">
      <button
        type="button"
        aria-label="Tutup"
        onClick={onClose}
        className="animate-fade absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm"
      />
      <div className="glass-strong animate-sheet safe-bottom relative w-full max-w-lg rounded-t-[28px] px-5 pb-6 pt-3">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl tracking-tight text-ink">Akun</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition hover:bg-white/5 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-leaf to-moss text-lg font-bold text-[#04140d]">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <p className="truncate text-xs text-ink-soft">{user.email}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-xs text-ink-soft">
          <ShieldCheck className="h-4 w-4 text-leaf" />
          Data tersimpan lokal di perangkat ini.
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="press mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-clay/30 bg-clay-soft px-4 text-sm font-bold text-clay disabled:opacity-60"
        >
          {loggingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4" />
          )}
          Keluar akun
        </button>
      </div>
    </div>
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
    <div className="glass rounded-3xl p-6">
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
      <p className="mt-3 font-display text-2xl tracking-tight text-ink sm:text-3xl">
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
  return <div className="skeleton h-56 rounded-2xl" />;
}

function DashboardSkeleton() {
  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="skeleton h-52 rounded-[26px] sm:col-span-2 xl:col-span-1" />
        <div className="skeleton h-52 rounded-3xl" />
        <div className="skeleton h-52 rounded-3xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="skeleton h-72 rounded-3xl lg:col-span-3" />
        <div className="skeleton h-72 rounded-3xl lg:col-span-2" />
      </div>
      <div className="skeleton h-72 rounded-3xl" />
    </div>
  );
}
