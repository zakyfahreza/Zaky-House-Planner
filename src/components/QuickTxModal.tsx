"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Check, Landmark, X } from "lucide-react";
import { CategoryIcon, getCategorySoftTone } from "@/components/CategoryIcon";
import { ModalPortal } from "@/components/ModalPortal";
import { formatCompactRupiah, formatRupiah, getTodayDateString } from "@/lib/format";
import type {
  BudgetCategory,
  FinancialAccount,
  TransactionType,
} from "@/types/planner";

interface QuickTxModalProps {
  open: boolean;
  onClose: () => void;
  categories: BudgetCategory[];
  accounts: FinancialAccount[];
  initialType?: TransactionType;
  initialCategoryId?: string | null;
  initialAmount?: number;
  initialTitle?: string;
  onSubmit: (payload: {
    type: TransactionType;
    amount: number;
    title: string;
    category_id: string | null;
    account_id?: string | null;
    transaction_date: string;
    notes?: string;
  }) => Promise<void>;
}

const QUICK_AMOUNTS_EXPENSE = [15000, 25000, 50000, 100000, 250000];
const QUICK_AMOUNTS_INCOME = [500000, 1000000, 3000000, 4500000];

export function QuickTxModal({
  open,
  onClose,
  categories,
  accounts,
  initialType = "expense",
  initialCategoryId = null,
  initialAmount = 0,
  initialTitle = "",
  onSubmit,
}: QuickTxModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [categoryId, setCategoryId] = useState<string>(
    initialCategoryId ??
      categories.find((c) => c.name.toLowerCase().includes("sayur"))?.id ??
      categories[0]?.id ??
      ""
  );
  const [accountId, setAccountId] = useState<string>(
    accounts.find((a) => a.is_primary)?.id ?? accounts[0]?.id ?? ""
  );
  const [amountStr, setAmountStr] = useState<string>(
    initialAmount > 0 ? String(initialAmount) : ""
  );
  const [title, setTitle] = useState<string>(initialTitle);
  const [date, setDate] = useState<string>(getTodayDateString());
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const numericAmount = Number(amountStr.replace(/\D/g, "")) || 0;
  const quickChips =
    type === "income" ? QUICK_AMOUNTS_INCOME : QUICK_AMOUNTS_EXPENSE;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (numericAmount <= 0) {
      setError("Masukkan nominal lebih dari Rp 0.");
      return;
    }

    const selectedCat = categories.find((c) => c.id === categoryId);
    const resolvedTitle =
      title.trim() ||
      (type === "income"
        ? "Pemasukan Rumah Tangga"
        : selectedCat?.name ?? "Pengeluaran");

    setSubmitting(true);
    try {
      await onSubmit({
        type,
        amount: numericAmount,
        title: resolvedTitle,
        category_id: type === "income" ? null : categoryId || null,
        account_id: accountId || null,
        transaction_date: date,
        notes,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan transaksi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[28px] border border-[var(--theme-border)] bg-white p-5 shadow-2xl sm:p-6"
        >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl text-[var(--theme-ink)]">
              Catat Transaksi
            </h2>
            <p className="text-xs text-[var(--theme-muted)]">
              Langsung masuk ke anggaran keluarga
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-2 text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Toggle Pengeluaran vs Pemasukan */}
        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--theme-surface-muted)] p-1.5 border border-[var(--theme-border)]">
          <button
            type="button"
            onClick={() => setType("expense")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
              type === "expense"
                ? "bg-[var(--theme-primary)] text-white shadow-xs"
                : "text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
            }`}
          >
            <ArrowUpRight className="h-4 w-4" />
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setType("income")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
              type === "income"
                ? "bg-[var(--theme-primary)] text-white shadow-xs"
                : "text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
            }`}
          >
            <ArrowDownLeft className="h-4 w-4" />
            Pemasukan
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nominal */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[var(--theme-muted)]">
              Nominal (Rp)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-[var(--theme-muted)]">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={
                  numericAmount > 0
                    ? numericAmount.toLocaleString("id-ID")
                    : ""
                }
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0"
                className="w-full rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] py-3 pl-12 pr-4 text-2xl font-extrabold tabular-nums text-[var(--theme-ink)] outline-none focus:border-[var(--theme-primary)] focus:bg-white focus:ring-2 focus:ring-[var(--theme-primary)]/15"
              />
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setAmountStr(String(chip))}
                  className="rounded-full border border-[var(--theme-border)] bg-[var(--theme-soft)]/55 px-2.5 py-1 text-[11px] font-bold text-[var(--theme-soft-text)] hover:bg-[var(--theme-soft)]"
                >
                  +{formatRupiah(chip)}
                </button>
              ))}
            </div>
          </div>

          {/* Pos Kategori dengan ikon pastel lembut */}
          {type === "expense" && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[var(--theme-muted)]">
                Pilih anggaran pengeluaran
              </label>
              <div className="grid grid-cols-2 gap-2">
                {categories.map((cat) => {
                  const active = cat.id === categoryId;
                  const tone = getCategorySoftTone(cat.icon);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`relative flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                        active
                          ? "border-[var(--theme-primary)] bg-[var(--theme-soft)] text-[var(--theme-ink)] shadow-2xs"
                          : "border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-ink)] hover:bg-white"
                      }`}
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: tone.bg, color: tone.fg }}
                      >
                        <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                      </span>
                      <span className="line-clamp-2 flex-1 leading-tight">
                        {cat.name}
                      </span>
                      {active && (
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--theme-primary)] text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Rekening / Dompet Terhubung */}
          {accounts.length > 0 && (
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--theme-muted)]">
                <Landmark className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                {type === "income"
                  ? "Masuk ke rekening / dompet"
                  : "Ambil dari rekening / dompet"}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {accounts.map((acc) => {
                  const active = acc.id === accountId;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setAccountId(acc.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                        active
                          ? "border-[var(--theme-primary)] bg-[var(--theme-soft)] text-[var(--theme-soft-text)] shadow-2xs"
                          : "border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                      }`}
                    >
                      <span>{acc.name}</span>
                      <span className="opacity-75 tabular-nums">
                        ({formatCompactRupiah(acc.balance)})
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setAccountId("")}
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                    accountId === ""
                      ? "border-[var(--theme-primary)] bg-[var(--theme-soft)] text-[var(--theme-soft-text)]"
                      : "border-[var(--theme-border)] bg-white text-[var(--theme-muted)]"
                  }`}
                >
                  Lainnya
                </button>
              </div>
            </div>
          )}

          {/* Keterangan & Tanggal */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                Keterangan singkat
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === "income"
                    ? "Gaji bulanan / bonus"
                    : "Belanja sayur pagi"
                }
                className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                Tanggal
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
              Catatan tambahan (opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Ganti oli + busi motor"
              className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--theme-primary)] py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            {submitting ? "Menyimpan..." : "Simpan Transaksi"}
          </button>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
}
