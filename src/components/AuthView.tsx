"use client";

import Image from "next/image";
import { useState } from "react";
import { Download, LogIn, Sparkles } from "lucide-react";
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
            Rumah Zaky{" "}
            <span className="italic text-[var(--theme-primary)]">Planner</span>
          </h1>
          <p className="mt-1 text-xs text-[var(--theme-muted)]">
            Budgeting Rumah Tangga &amp; Planner Menu Masakan 30 Hari
          </p>
        </div>

        <div className="card-elevated rounded-[26px] p-6">
          <div className="mb-5 flex items-center gap-2 border-b border-[var(--theme-border)] pb-3.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--theme-soft)] text-[var(--theme-primary)]">
              <LogIn className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[var(--theme-ink)]">
                Masuk Akun Keluarga
              </h2>
              <p className="text-[11px] text-[var(--theme-muted)]">
                Gunakan username atau email terdaftar untuk masuk
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                Username atau Email
              </label>
              <input
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin atau nama@email.com"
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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
                required
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-[var(--theme-primary)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
            >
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

          <a
            href="/downloads/planner-rumah-tangga.apk"
            download="Planner-Rumah-Tangga.apk"
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] py-2.5 text-xs font-bold text-[var(--theme-ink)] transition hover:bg-[var(--theme-soft)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
            Download Aplikasi Android (.apk)
          </a>
        </div>
      </div>
    </div>
  );
}
