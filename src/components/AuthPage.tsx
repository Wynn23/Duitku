import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Wallet,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { UserDTO } from "@/lib/types";

type Mode = "login" | "register";

export default function AuthPage({ mode }: { mode: Mode }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await api<{ user: UserDTO }>(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(
          isRegister ? { name, email, password } : { email, password },
        ),
      });

      setUser(data.user);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-leaf/20 blur-[100px]" />
        <div className="absolute -left-20 top-40 h-64 w-64 rounded-full bg-gold/12 blur-[100px]" />
        <div className="absolute bottom-0 left-1/2 h-64 w-80 -translate-x-1/2 rounded-full bg-moss/25 blur-[110px]" />
      </div>

      <div className="relative z-10 grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
        {/* Brand showcase (desktop) */}
        <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-white/5 p-12 lg:flex">
          <div className="grain absolute inset-0" aria-hidden="true" />

          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl grad-primary">
              <Wallet className="h-6 w-6 text-[#04140d]" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-ink">Duitku</p>
              <p className="text-xs text-ink-soft">Catatan keuangan pribadi</p>
            </div>
          </div>

          <div className="relative max-w-lg">
            <span className="inline-flex items-center gap-1.5 rounded-full chip px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-leaf">
              <Sparkles className="h-3.5 w-3.5" />
              Uangmu, lebih terlihat
            </span>
            <h1 className="mt-5 font-display text-5xl leading-[1.04] tracking-tight text-ink">
              Kendalikan uangmu,{" "}
              <span className="text-gradient">satu transaksi</span> demi satu.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-ink-soft">
              Catat pemasukan dan pengeluaran, lalu lihat ke mana uangmu pergi
              lewat ringkasan yang jelas dan menenangkan.
            </p>

            <div className="mt-9 space-y-4">
              {[
                {
                  icon: BarChart3,
                  title: "Grafik yang mudah dibaca",
                  text: "Komposisi pengeluaran dan arus kas 6 bulan.",
                },
                {
                  icon: ShieldCheck,
                  title: "Data privat per akun",
                  text: "Tersimpan lokal di perangkatmu, tanpa iklan.",
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl chip text-leaf">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-soft">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Floating balance preview */}
          <div className="relative max-w-sm">
            <div className="aurora-hero rounded-3xl p-5 animate-float">
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-ink-soft">Saldo bulan ini</span>
                  <span className="rounded-full bg-leaf/20 px-2 py-0.5 text-[10px] font-bold text-leaf">
                    +12,4%
                  </span>
                </div>
                <p className="mt-2 font-display text-3xl tracking-tight text-ink">
                  Rp 4.280.000
                </p>
                <div className="mt-4 flex items-end gap-1.5">
                  {[42, 58, 36, 74, 52, 88, 64, 92, 70, 84].map((height, i) => (
                    <span
                      key={i}
                      className="flex-1 rounded-t bg-gradient-to-t from-leaf/40 to-leaf/80"
                      style={{ height: `${height * 0.5}px` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Form */}
        <main className="flex min-h-dvh flex-col px-5 py-8 sm:px-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl grad-primary">
              <Wallet className="h-5 w-5 text-[#04140d]" />
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-ink">Duitku</p>
              <p className="text-[11px] text-ink-soft">
                Catatan keuangan pribadi
              </p>
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full chip px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-leaf">
              {isRegister ? "Mulai sekarang" : "Selamat datang kembali"}
            </span>
            <h2 className="mt-4 font-display text-[2.15rem] leading-[1.08] tracking-tight text-ink sm:text-4xl">
              {isRegister ? (
                <>
                  Buat akun <span className="text-gradient">baru</span>
                </>
              ) : (
                <>
                  Masuk ke <span className="text-gradient">akunmu</span>
                </>
              )}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              {isRegister
                ? "Butuh satu menit untuk mulai mencatat keuanganmu."
                : "Lanjutkan mengelola pemasukan dan pengeluaranmu."}
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {isRegister && (
                <Field
                  icon={<User className="h-4 w-4" />}
                  label="Nama"
                  type="text"
                  value={name}
                  onChange={setName}
                  placeholder="Nama kamu"
                  autoComplete="name"
                  required
                />
              )}

              <Field
                icon={<Mail className="h-4 w-4" />}
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                placeholder="nama@email.com"
                autoComplete="email"
                required
              />

              <Field
                icon={<Lock className="h-4 w-4" />}
                label="Password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={setPassword}
                placeholder="Minimal 6 karakter"
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Sembunyikan password" : "Tampilkan password"
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft transition hover:bg-white/5 hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-clay/30 bg-clay-soft px-4 py-3 text-sm text-clay animate-pop"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl grad-primary px-4 text-sm font-extrabold transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    {isRegister ? "Daftar sekarang" : "Masuk"}
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-ink-soft">
              {isRegister ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
              <Link
                to={isRegister ? "/login" : "/register"}
                className="font-semibold text-leaf underline decoration-leaf/30 underline-offset-4 transition hover:text-ink"
              >
                {isRegister ? "Masuk" : "Daftar gratis"}
              </Link>
            </p>

            <div className="mt-8 flex items-center justify-center gap-1.5 text-[11px] text-ink-soft/70">
              <ShieldCheck className="h-3.5 w-3.5" />
              100% offline di perangkat • tanpa iklan
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function Field({
  icon,
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  trailing,
}: {
  icon: ReactNode;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete?: string;
  required?: boolean;
  trailing?: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
      <div className="flex items-center gap-2 rounded-xl border border-line bg-white/[0.03] px-3.5 py-1 transition focus-within:border-leaf/60 focus-within:ring-4 focus-within:ring-leaf/10">
        <span className="pointer-events-none text-ink-soft">{icon}</span>
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          className="min-h-10 w-full bg-transparent py-2 text-sm text-ink outline-none placeholder:text-ink-soft/50"
        />
        {trailing}
      </div>
    </label>
  );
}
