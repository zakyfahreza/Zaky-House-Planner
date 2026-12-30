"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Banknote,
  Landmark,
  Pencil,
  PiggyBank,
  Plus,
  Smartphone,
  Star,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { ModalPortal } from "@/components/ModalPortal";
import { formatCompactRupiah, formatRupiah } from "@/lib/format";
import type { AccountType, FinancialAccount } from "@/types/planner";

interface AccountManagerSectionProps {
  accounts: FinancialAccount[];
  onCreateAccount: (input: {
    name: string;
    account_type: AccountType;
    account_number?: string | null;
    balance: number;
    is_primary?: boolean;
    color?: string;
    notes?: string | null;
  }) => Promise<void>;
  onUpdateAccount: (
    accountId: string,
    updates: {
      name?: string;
      account_type?: AccountType;
      account_number?: string | null;
      balance?: number;
      is_primary?: boolean;
      notes?: string | null;
    }
  ) => Promise<void>;
  onDeleteAccount: (accountId: string) => Promise<void>;
}

const ACCOUNT_TYPE_META: Record<
  AccountType,
  {
    label: string;
    color: string;
    bg: string;
    fg: string;
  }
> = {
  bank: {
    label: "Rekening Bank",
    color: "#3D6B52",
    bg: "#E7EFE9",
    fg: "#284B38",
  },
  cash: {
    label: "Dompet Tunai",
    color: "#9A6B21",
    bg: "#FBF3E4",
    fg: "#9A6B21",
  },
  ewallet: {
    label: "E-Wallet",
    color: "#2F5D8C",
    bg: "#E6EFF8",
    fg: "#2F5D8C",
  },
  savings: {
    label: "Tabungan",
    color: "#5A856D",
    bg: "#EAF3ED",
    fg: "#3D6B52",
  },
};

function AccountTypeIcon({
  type,
  className = "h-4 w-4",
}: {
  type: AccountType;
  className?: string;
}) {
  switch (type) {
    case "bank":
      return <Landmark className={className} />;
    case "cash":
      return <Banknote className={className} />;
    case "ewallet":
      return <Smartphone className={className} />;
    case "savings":
      return <PiggyBank className={className} />;
  }
}

export function AccountManagerSection({
  accounts,
  onCreateAccount,
  onUpdateAccount,
  onDeleteAccount,
}: AccountManagerSectionProps) {
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [editingAccount, setEditingAccount] = useState<FinancialAccount | null>(
    null
  );

  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("bank");
  const [accountNumber, setAccountNumber] = useState("");
  const [balanceStr, setBalanceStr] = useState("0");
  const [notes, setNotes] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalBalance = accounts.reduce(
    (sum, acc) => sum + Number(acc.balance),
    0
  );

  function openAddModal() {
    setError(null);
    setEditingAccount(null);
    setName("");
    setAccountType("bank");
    setAccountNumber("");
    setBalanceStr("");
    setNotes("");
    setIsPrimary(accounts.length === 0);
    setModalMode("add");
  }

  function openEditModal(acc: FinancialAccount) {
    setError(null);
    setEditingAccount(acc);
    setName(acc.name);
    setAccountType(acc.account_type);
    setAccountNumber(acc.account_number ?? "");
    setBalanceStr(String(acc.balance));
    setNotes(acc.notes ?? "");
    setIsPrimary(acc.is_primary);
    setModalMode("edit");
  }

  function closeModal() {
    setModalMode(null);
    setEditingAccount(null);
  }

  const parsedBalance = Number(balanceStr.replace(/[^\d-]/g, "")) || 0;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Nama rekening / dompet wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      if (modalMode === "add") {
        await onCreateAccount({
          name: name.trim(),
          account_type: accountType,
          account_number: accountNumber.trim() || null,
          balance: Math.max(0, parsedBalance),
          is_primary: isPrimary,
          color: ACCOUNT_TYPE_META[accountType].color,
          notes: notes.trim() || null,
        });
      } else if (modalMode === "edit" && editingAccount) {
        await onUpdateAccount(editingAccount.id, {
          name: name.trim(),
          account_type: accountType,
          account_number: accountNumber.trim() || null,
          balance: Math.max(0, parsedBalance),
          is_primary: isPrimary,
          notes: notes.trim() || null,
        });
      }
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan rekening.");
    } finally {
      setSaving(false);
    }
  }

  function adjustBalanceBy(delta: number) {
    const next = Math.max(0, parsedBalance + delta);
    setBalanceStr(String(next));
  }

  return (
    <section className="card-elevated relative overflow-hidden rounded-[24px] p-4 sm:p-5">
      <Image
        src="/assets/watercolor-wash.jpg"
        alt=""
        width={900}
        height={500}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-22 mix-blend-multiply"
      />
      <Image
        src="/assets/botanical-olive.png"
        alt=""
        width={513}
        height={947}
        aria-hidden="true"
        className="pointer-events-none -bottom-10 -right-4 absolute h-44 w-auto select-none opacity-15"
      />

      <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="font-display text-lg text-[var(--theme-ink)] sm:text-xl">
              Rekening &amp;{" "}
              <span className="italic text-[var(--theme-primary)]">
                Pengaturan Saldo
              </span>
            </h3>
            <p className="text-[11px] text-[var(--theme-muted)]">
              Kelola rekening bank, dompet tunai, e-wallet &amp; sesuaikan saldo
              nyata keluarga
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--theme-primary)] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--theme-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Rekening
          </button>
        </div>

        {/* Kartu Ringkasan Total Saldo */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--theme-soft-strong)] bg-gradient-to-r from-[var(--theme-soft)]/85 via-white/90 to-[#FBF7ED]/90 px-4 py-3.5 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--theme-primary)] text-white shadow-2xs">
              <Wallet className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[var(--theme-muted)]">
                Total saldo seluruh rekening ({accounts.length} akun)
              </p>
              <p className="text-xl font-extrabold tabular-nums text-[var(--theme-dark)] sm:text-2xl">
                {formatRupiah(totalBalance)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["bank", "cash", "ewallet", "savings"] as AccountType[]).map(
              (typeKey) => {
                const subTotal = accounts
                  .filter((a) => a.account_type === typeKey)
                  .reduce((sum, a) => sum + Number(a.balance), 0);
                if (subTotal <= 0) return null;
                const meta = ACCOUNT_TYPE_META[typeKey];
                return (
                  <span
                    key={typeKey}
                    className="rounded-full border border-white/80 bg-white/90 px-2.5 py-1 text-[10px] font-bold text-[var(--theme-ink)]"
                  >
                    {meta.label}: {formatCompactRupiah(subTotal)}
                  </span>
                );
              }
            )}
          </div>
        </div>

        {/* Daftar Rekening */}
        {accounts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--theme-border)] bg-white/80 p-6 text-center">
            <p className="text-xs font-semibold text-[var(--theme-muted)]">
              Belum ada rekening atau dompet tercatat. Klik{" "}
              <strong>Tambah Rekening</strong> untuk mulai mengatur saldo.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {accounts.map((acc) => {
              const meta = ACCOUNT_TYPE_META[acc.account_type];
              return (
                <div
                  key={acc.id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 shadow-2xs backdrop-blur-xs transition ${
                    acc.is_primary
                      ? "border-[var(--theme-primary)]/45 bg-white/95"
                      : "border-white/90 bg-white/88"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: meta.bg, color: meta.fg }}
                      >
                        <AccountTypeIcon
                          type={acc.account_type}
                          className="h-4 w-4"
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-extrabold leading-snug text-[var(--theme-ink)]">
                            {acc.name}
                          </p>
                          {acc.is_primary && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--theme-soft)] px-2 py-0.5 text-[9px] font-bold text-[var(--theme-soft-text)]">
                              <Star className="h-2.5 w-2.5 fill-current" />
                              Utama
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--theme-muted)]">
                          {meta.label}
                          {acc.account_number ? ` • ${acc.account_number}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(acc)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/75 px-2.5 py-1 text-[11px] font-bold text-[var(--theme-soft-text)] transition hover:bg-[var(--theme-soft)]"
                        aria-label={`Atur saldo ${acc.name}`}
                      >
                        <Pencil className="h-3 w-3" />
                        Atur Saldo
                      </button>
                      {accounts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteAccount(acc.id)}
                          className="rounded-lg p-1.5 text-[var(--theme-muted)] hover:bg-red-50 hover:text-red-600"
                          aria-label={`Hapus ${acc.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-2 border-t border-[var(--theme-border)]/60 pt-2.5">
                    <div>
                      <p className="text-[10px] font-semibold text-[var(--theme-muted)]">
                        Saldo saat ini
                      </p>
                      <p className="text-lg font-extrabold tabular-nums text-[var(--theme-ink)]">
                        {formatRupiah(acc.balance)}
                      </p>
                    </div>
                    {acc.notes && (
                      <p className="max-w-[55%] truncate text-right text-[10px] text-[var(--theme-muted)]">
                        {acc.notes}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Rekening & Atur Saldo */}
      {modalMode && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={closeModal}
          >
            <form
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-[28px] border border-[var(--theme-border)] bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl text-[var(--theme-ink)]">
                    {modalMode === "add"
                      ? "Tambah Rekening Baru"
                      : `Atur Saldo & Info: ${editingAccount?.name}`}
                  </h3>
                  <p className="text-xs text-[var(--theme-muted)]">
                    Sesuaikan nama rekening, nomor, serta saldo nyata saat ini
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--theme-surface-muted)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                  aria-label="Tutup modal rekening"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                  Saldo saat ini (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[var(--theme-muted)]">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={
                      parsedBalance > 0
                        ? parsedBalance.toLocaleString("id-ID")
                        : balanceStr === "0"
                        ? "0"
                        : ""
                    }
                    onChange={(e) => setBalanceStr(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] py-3 pl-10 pr-4 text-xl font-extrabold tabular-nums text-[var(--theme-ink)] outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    { label: "+50rb", val: 50000 },
                    { label: "+100rb", val: 100000 },
                    { label: "+500rb", val: 500000 },
                    { label: "-50rb", val: -50000 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => adjustBalanceBy(chip.val)}
                      className="rounded-full border border-[var(--theme-border)] bg-[var(--theme-soft)]/60 px-2.5 py-1 text-[11px] font-bold text-[var(--theme-soft-text)] hover:bg-[var(--theme-soft)]"
                    >
                      {chip.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setBalanceStr("0")}
                    className="rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--theme-muted)]"
                  >
                    Nolkan
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                    Nama rekening / dompet
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Misal: Bank Mandiri / Tunai"
                    className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                    Jenis akun
                  </label>
                  <select
                    value={accountType}
                    onChange={(e) =>
                      setAccountType(e.target.value as AccountType)
                    }
                    className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  >
                    <option value="bank">Rekening Bank</option>
                    <option value="cash">Dompet Tunai</option>
                    <option value="ewallet">E-Wallet</option>
                    <option value="savings">Tabungan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                    No. rekening / HP (opsional)
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Misal: •••• 4821"
                    className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                    Catatan (opsional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Misal: Khusus belanja"
                    className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-xs font-semibold text-[var(--theme-ink)]">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                  className="h-4 w-4 accent-[var(--theme-primary)]"
                />
                Jadikan rekening utama (otomatis terpilih saat catat transaksi)
              </label>

              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] py-3 text-xs font-bold text-[var(--theme-muted)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-2xl bg-[var(--theme-primary)] py-3 text-xs font-bold text-white shadow-sm hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Rekening"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </section>
  );
}
