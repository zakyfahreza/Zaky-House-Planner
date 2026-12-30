"use client";

import Image from "next/image";
import { useState } from "react";
import { Download, LogIn, ShieldPlus, Sparkles } from "lucide-react";
import { SiteIcon } from "@/components/SiteIcon";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface AuthViewProps {
  onSuccessLogin: () => Promise<void>;
  onEnterDemoMode: () => void;
}

export function AuthView({ onSuccessLogin, onEnterDemoMode }: AuthViewProps) {
  const supabaseReady = isSupabaseConfigured();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [householdName, setHouseholdName] = useState("Rumah Tangga Kami");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!supabaseReady) {
      setError(
        "Supabase belum dihubungkan di .env.local. Anda bisa langsung klik 'Coba Mode Demo Lokal' di bawah untuk melihat dan mencoba seluruh fiturnya."
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setLoading(true);
    try {
      if (mode === "login") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        await onSuccessLogin();
      } else {
        const res = await fetch("/api/auth/register-household", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
            fullName: fullName.trim(),
            householdName: householdName.trim(),
          }),
        });
        const json = await res.json();

        if (json?.fallbackToClientSignUp) {
          const { data: signUpData, error: signUpErr } =
            await supabase.auth.signUp({
              email: email.trim().toLowerCase(),
              password,
              options: { data: { full_name: fullName.trim() } },
            });
          if (signUpErr) {
            setError(signUpErr.message);
            return;
          }
          if (signUpData.session) {
            await supabase.rpc("bootstrap_household_for_user", {
              p_household_name: householdName.trim(),
              p_full_name: fullName.trim(),
              p_avatar_label: "Super Admin",
            });
            await onSuccessLogin();
          } else {
            setInfo(
              "Akun dibuat! Silakan cek email verifikasi dari Supabase lalu login."
            );
            setMode("login");
          }
          return;
        }

        if (!res.ok) {
          setError(json.error || "Gagal membuat rumah tangga baru.");
          return;
        }

        const { error: autoLoginErr } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (autoLoginErr) {
          setInfo("Akun Super Admin berhasil dibuat. Silakan login.");
          setMode("login");
          return;
        }
        await onSuccessLogin();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <Image
        src="/assets/watercolor-wash.jpg"
        alt=""
        width={900}
        height={400}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-20 mix-blend-multiply"
      />
      <Image
        src="/assets/botanical-blossom.png"
        alt=""
        width={795}
        height={943}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -right-10 h-64 w-auto select-none opacity-35 sm:h-80"
      />
      <div className="relative z-10 w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--theme-primary)] text-white shadow-lg">
            <SiteIcon iconId="house-planner" className="h-7 w-7" />
          </div>
          <h1 className="mt-3 font-display text-3xl text-[var(--theme-ink)]">
            RumahZaky{" "}
            <span className="italic text-[var(--theme-primary)]">Planner</span>
          </h1>
          <p className="mt-1 text-xs text-[var(--theme-muted)]">
            Budgeting Rumah Tangga &amp; Planner Menu Masakan 30 Hari
          </p>
        </div>

        <div className="card-elevated rounded-[26px] p-6">
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--theme-surface-muted)] p-1 border border-[var(--theme-border)]">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                mode === "login"
                  ? "bg-white text-[var(--theme-primary)] shadow-2xs"
                  : "text-[var(--theme-muted)]"
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                mode === "register"
                  ? "bg-white text-[var(--theme-primary)] shadow-2xs"
                  : "text-[var(--theme-muted)]"
              }`}
            >
              <ShieldPlus className="h-3.5 w-3.5" />
              Daftar Super Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                    Nama rumah tangga
                  </label>
                  <input
                    type="text"
                    value={householdName}
                    onChange={(e) => setHouseholdName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                    Nama lengkap Anda (Super Admin)
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Misal: Zaky"
                    className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
                    required
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
                required
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}
            {info && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                {info}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-[var(--theme-primary)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
            >
              {loading
                ? "Memproses..."
                : mode === "login"
                ? "Masuk ke Planner"
                : "Buat Akun Super Admin"}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] text-[var(--theme-muted)]">
            <span className="h-px flex-1 bg-[var(--theme-border)]" />
            <span>atau</span>
            <span className="h-px flex-1 bg-[var(--theme-border)]" />
          </div>

          <button
            type="button"
            onClick={onEnterDemoMode}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)] py-3 text-xs font-extrabold text-[var(--theme-soft-text)] transition hover:opacity-90"
          >
            <Sparkles className="h-4 w-4" />
            Coba Mode Demo Lokal (Langsung Tanpa Setup)
          </button>
          <p className="mt-2 text-center text-[11px] text-[var(--theme-muted)]">
            {supabaseReady
              ? "Supabase terhubung. Login untuk sinkronisasi antar HP."
              : "Supabase belum diisi di .env.local — gunakan Mode Demo untuk pratinjau langsung."}
          </p>

          <a
            href="/downloads/planner-rumah-tangga.apk"
            download="Planner-Rumah-Tangga.apk"
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] py-2.5 text-xs font-bold text-[var(--theme-ink)] transition hover:bg-[var(--theme-soft)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
            Download Aplikasi Android (.apk)
          </a>
        </div>
      </div>
    </div>
  );
}
