"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Bot,
  CalendarDays,
  Download,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldCheck,
  Sparkles,
  User,
  Wallet,
} from "lucide-react";
import { SiteIcon } from "@/components/SiteIcon";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface AuthViewProps {
  onSuccessLogin: () => Promise<void>;
  onEnterDemoMode: () => void;
}

const DEFAULT_LOGIN_DOMAIN = "rumahzaky.id";

function resolveLoginEmail(rawInput: string): string {
  const cleaned = rawInput.trim().toLowerCase();
  if (!cleaned) return "";
  return cleaned.includes("@") ? cleaned : `${cleaned}@${DEFAULT_LOGIN_DOMAIN}`;
}

export function AuthView({ onSuccessLogin, onEnterDemoMode }: AuthViewProps) {
  const supabaseReady = isSupabaseConfigured();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!supabaseReady) {
      setError(
        "Supabase belum dihubungkan di environment variables. Anda bisa memakai Mode Demo Lokal sementara."
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const resolvedEmail = resolveLoginEmail(identifier);
    if (!resolvedEmail || !password) {
      setError("Masukkan username/email dan password terlebih dahulu.");
      return;
    }

    setLoading(true);
    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: resolvedEmail,
        password,
      });
      if (signInErr) {
        setError("Username/email atau password salah. Silakan periksa kembali.");
        return;
      }
      await onSuccessLogin();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-6">
      {/* Ambient botanical watercolor background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#CDE0D3]/55 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-[420px] w-[420px] rounded-full bg-[#E5DEC9]/60 blur-3xl"
      />
      <Image
        src="/assets/watercolor-wash.jpg"
        alt=""
        width={900}
        height={600}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-22 mix-blend-multiply"
      />
      <Image
        src="/assets/botanical-branch.png"
        alt=""
        width={600}
        height={600}
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 -top-8 hidden h-72 w-auto select-none opacity-25 md:block"
      />
      <Image
        src="/assets/botanical-blossom.png"
        alt=""
        width={795}
        height={943}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -right-10 h-64 w-auto select-none opacity-30 sm:h-80"
      />

      {/* Dimensional Two-Tone Showcase Frame */}
      <div className="relative z-10 w-full max-w-4xl overflow-hidden rounded-[32px] border border-white/85 bg-white/90 shadow-[0_30px_70px_-22px_rgba(31,58,43,0.28),0_8px_20px_-8px_rgba(31,58,43,0.1)] backdrop-blur-xl lg:grid lg:grid-cols-12">
        {/* Left Editorial Botanical Showcase Panel (Desktop) / Top Header Banner (Mobile) */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1F3A2B] via-[#2C523E] to-[#3D6B52] p-6 text-white sm:p-8 lg:col-span-5 lg:p-9">
          <Image
            src="/assets/watercolor-wash.jpg"
            alt=""
            width={900}
            height={600}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-15 mix-blend-soft-light"
          />
          <Image
            src="/assets/botanical-olive.png"
            alt=""
            width={513}
            height={947}
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-14 -right-8 h-64 w-auto select-none opacity-22 brightness-150"
          />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-inner backdrop-blur-md">
                  <SiteIcon iconId="house-planner" className="h-6 w-6 text-white" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#DCEBE1]">
                    <Sparkles className="h-3 w-3" />
                    Edisi Keluarga
                  </span>
                  <h1 className="mt-1 font-display text-2xl leading-tight text-white sm:text-[28px]">
                    Rumah Zaky{" "}
                    <span className="italic text-[#CBE3D3]">Planner</span>
                  </h1>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#DDEADF] sm:text-[13px]">
              Satu ruang tenang untuk mengelola keuangan rumah tangga, tagihan
              rutin, menu masakan 30 hari, hingga daftar belanja tukang sayur.
            </p>
          </div>

          {/* Highlight Cards (shown neatly on desktop, compact pills on mobile) */}
          <div className="relative z-10 mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:mt-7 lg:grid-cols-1">
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-md">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#DCEBE1]">
                <Wallet className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">
                  Keuangan &amp; Anggaran
                </p>
                <p className="truncate text-[10.5px] text-[#CFE2D6]">
                  Saldo rekening, pos &amp; tagihan
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-md">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#DCEBE1]">
                <CalendarDays className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Menu 30 Hari</p>
                <p className="truncate text-[10.5px] text-[#CFE2D6]">
                  2x masak harian &amp; rekap sayur
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-md">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#DCEBE1]">
                <Bot className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Asisten AI</p>
                <p className="truncate text-[10.5px] text-[#CFE2D6]">
                  Diskusi suara &amp; rekomendasi
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-6 hidden items-center justify-between border-t border-white/15 pt-4 text-xs text-[#D6E6DC] lg:flex">
            <span className="font-handwriting text-sm">
              Terhubung rapi untuk suami &amp; istri
            </span>
            <ShieldCheck className="h-4 w-4 text-[#CBE3D3]" />
          </div>
        </div>

        {/* Right Login Form Surface */}
        <div className="relative flex flex-col justify-center bg-gradient-to-b from-white to-[#FAF9F4] p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)] text-[var(--theme-primary)] shadow-2xs">
                <LogIn className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="font-display text-xl text-[var(--theme-ink)] sm:text-2xl">
                  Masuk Akun Keluarga
                </h2>
                <p className="text-xs text-[var(--theme-muted)]">
                  Masukkan username atau email terdaftar untuk melanjutkan
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[var(--theme-ink)]">
                  Username atau Email
                </label>
                <div className="group relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[var(--theme-muted)] transition-colors group-focus-within:text-[var(--theme-primary)]">
                    <User className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin atau nama@email.com"
                    className="w-full rounded-2xl border border-[var(--theme-border)] bg-white py-3 pl-10 pr-4 text-sm text-[var(--theme-ink)] shadow-[inset_0_1px_2px_rgba(31,58,43,0.05)] outline-none transition focus:border-[var(--theme-primary)] focus:ring-4 focus:ring-[var(--theme-primary)]/12"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[var(--theme-ink)]">
                  Password
                </label>
                <div className="group relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[var(--theme-muted)] transition-colors group-focus-within:text-[var(--theme-primary)]">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full rounded-2xl border border-[var(--theme-border)] bg-white py-3 pl-10 pr-11 text-sm text-[var(--theme-ink)] shadow-[inset_0_1px_2px_rgba(31,58,43,0.05)] outline-none transition focus:border-[var(--theme-primary)] focus:ring-4 focus:ring-[var(--theme-primary)]/12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-2.5 flex items-center px-1.5 text-[var(--theme-muted)] transition hover:text-[var(--theme-ink)]"
                    aria-label={
                      showPassword ? "Sembunyikan password" : "Lihat password"
                    }
                    title={
                      showPassword ? "Sembunyikan password" : "Lihat password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#3D6B52] to-[#2B513D] py-3.5 text-sm font-bold text-white shadow-[0_14px_28px_-12px_rgba(40,75,56,0.65)] transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                {loading ? "Memproses..." : "Masuk ke Planner"}
              </button>
            </form>

            {!supabaseReady && (
              <>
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
                  Coba Mode Demo Lokal
                </button>
              </>
            )}

            <div className="mt-5 border-t border-[var(--theme-border)]/80 pt-4">
              <a
                href="/downloads/planner-rumah-tangga.apk"
                download="Planner-Rumah-Tangga.apk"
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--theme-border)] bg-white py-2.5 text-xs font-bold text-[var(--theme-ink)] shadow-2xs transition hover:border-[var(--theme-soft-strong)] hover:bg-[var(--theme-soft)]/50"
              >
                <Download className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                Download Aplikasi Android (.apk)
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
