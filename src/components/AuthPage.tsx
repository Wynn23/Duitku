import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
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
    <div className="grid min-h-dvh bg-paper lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-moss-deep p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="pointer-events-none absolute -left-24 top-24 h-80 w-80 rounded-full bg-leaf/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-gold/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-paper/10 ring-1 ring-white/15">
            <Wallet className="h-6 w-6 text-paper" />
          </div>
          <div>
            <p className="text-lg font-semibold tracking-tight">Duitku</p>
            <p className="text-xs text-white/55">Catatan keuangan pribadi</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-paper/50">
            Uangmu, lebih terlihat
          </p>
          <h1 className="font-display text-5xl leading-[1.05] tracking-tight text-paper">
            Kendalikan uangmu, satu transaksi demi satu.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
            Catat pemasukan dan pengeluaran, lalu lihat ke mana uangmu pergi
            lewat ringkasan yang jelas dan menenangkan.
          </p>

          <div className="mt-10 space-y-4">
            {[
              {
                icon: BarChart3,
                title: "Grafik yang mudah dibaca",
                text: "Komposisi pengeluaran dan arus kas 6 bulan.",
              },
              {
                icon: ShieldCheck,
                title: "Data privat per akun",
                text: "Sesi terenkripsi, tersimpan lokal di perangkatmu.",
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper/10 ring-1 ring-white/10">
                  <item.icon className="h-5 w-5 text-paper/80" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-paper">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-sm text-white/55">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/55">Saldo bulan ini</span>
              <span className="rounded-full bg-leaf/25 px-2 py-0.5 text-[10px] font-semibold text-leaf-soft">
                +12,4%
              </span>
            </div>
            <p className="mt-2 font-display text-3xl tracking-tight text-paper">
              Rp 4.280.000
            </p>
            <div className="mt-4 flex items-end gap-1.5">
              {[42, 58, 36, 74, 52, 88, 64, 92, 70, 84].map((height, index) => (
                <span
                  key={index}
                  className="flex-1 rounded-t bg-paper/25"
                  style={{ height: `${height * 0.5}px` }}
                />
              ))}
            </div>
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-9 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-moss-deep">
              <Wallet className="h-5 w-5 text-paper" />
            </div>
            <div>
              <p className="text-lg font-semibold leading-tight text-ink">
                Duitku
              </p>
              <p className="text-xs text-ink-soft">Catatan keuangan pribadi</p>
            </div>
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-leaf">
            {isRegister ? "Mulai sekarang" : "Selamat datang kembali"}
          </p>
          <h2 className="mt-2 font-display text-4xl leading-tight tracking-tight text-ink">
            {isRegister ? "Buat akun baru" : "Masuk ke akunmu"}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {isRegister
              ? "Butuh satu menit untuk mulai mencatat keuanganmu."
              : "Lanjutkan mengelola pemasukan dan pengeluaranmu."}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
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
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="Minimal 6 karakter"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
            />

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-clay/25 bg-clay-soft px-4 py-3 text-sm text-clay"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-moss/20 transition hover:bg-moss-deep disabled:cursor-not-allowed disabled:opacity-70"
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

          <p className="mt-7 text-center text-sm text-ink-soft">
            {isRegister ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
            <Link
              to={isRegister ? "/login" : "/register"}
              className="font-semibold text-moss underline decoration-leaf/30 underline-offset-4 transition hover:text-leaf"
            >
              {isRegister ? "Masuk" : "Daftar gratis"}
            </Link>
          </p>
        </div>
      </main>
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
}: {
  icon: ReactNode;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft/60">
          {icon}
        </span>
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          className="w-full rounded-xl border border-line bg-surface py-3 pl-11 pr-4 text-sm text-ink shadow-sm outline-none transition placeholder:text-ink-soft/45 focus:border-leaf focus:ring-4 focus:ring-leaf/10"
        />
      </div>
    </label>
  );
}
