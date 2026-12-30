"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Landmark,
  ListChecks,
  Pencil,
  Plus,
  TableProperties,
  Trash2,
  X,
} from "lucide-react";
import { AccountManagerSection } from "@/components/AccountManagerSection";
import { CategoryIcon, getCategorySoftTone } from "@/components/CategoryIcon";
import { ModalPortal } from "@/components/ModalPortal";
import { MonthCalendar } from "@/components/MonthCalendar";
import type { MonthlyBudgetSummary } from "@/lib/budget";
import {
  formatCompactRupiah,
  formatDateShort,
  formatMonthLabel,
  formatRupiah,
  getCurrentPlanDay,
} from "@/lib/format";
import type {
  AccountType,
  BudgetCategory,
  CategoryGroupType,
  PlannerSnapshot,
  TransactionType,
} from "@/types/planner";

interface BudgetTabProps {
  snapshot: PlannerSnapshot;
  summary: MonthlyBudgetSummary;
  monthKey: string;
  onQuickAdd: (opts?: {
    type?: TransactionType;
    categoryId?: string | null;
  }) => void;
  onUpdateCategoryBudget: (
    categoryId: string,
    monthlyLimit: number,
    dueDay: number | null
  ) => Promise<void>;
  onAddCategory: (input: {
    name: string;
    group_type: CategoryGroupType;
    monthly_limit: number;
    due_day: number | null;
    icon: string;
    color: string;
  }) => Promise<void>;
  onDeleteTransaction: (txId: string) => Promise<void>;
  onToggleBillPaid: (category: BudgetCategory, amount: number) => Promise<void>;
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

const GROUP_LABELS: Record<CategoryGroupType, string> = {
  fixed_bill: "Tagihan wajib",
  living: "Kebutuhan harian",
  sinking_fund: "Dana cadangan",
};

export function BudgetTab({
  snapshot,
  summary,
  monthKey,
  onQuickAdd,
  onUpdateCategoryBudget,
  onAddCategory,
  onDeleteTransaction,
  onToggleBillPaid,
  onCreateAccount,
  onUpdateAccount,
  onDeleteAccount,
}: BudgetTabProps) {
  const todayDay = getCurrentPlanDay();
  const [subTab, setSubTab] = useState<
    "envelopes" | "accounts" | "bills" | "calendar" | "history"
  >("envelopes");
  const [selectedCalDay, setSelectedCalDay] = useState<number>(todayDay);
  const [txFilter, setTxFilter] = useState<"all" | "income" | "expense">("all");
  const [editingCat, setEditingCat] = useState<BudgetCategory | null>(null);
  const [editLimit, setEditLimit] = useState("");
  const [editDueDay, setEditDueDay] = useState("");
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatGroup, setNewCatGroup] = useState<CategoryGroupType>("living");
  const [newCatLimit, setNewCatLimit] = useState("200000");

  const monthTx = snapshot.transactions.filter(
    (t) =>
      t.transaction_date.startsWith(monthKey) &&
      (txFilter === "all" || t.type === txFilter)
  );

  const selectedCalDateKey = `${monthKey}-${String(selectedCalDay).padStart(
    2,
    "0"
  )}`;
  const calDayTx = snapshot.transactions.filter(
    (t) => t.transaction_date === selectedCalDateKey
  );
  const calDayBills = summary.categoryStatuses.filter(
    (cs) =>
      cs.category.group_type === "fixed_bill" &&
      cs.category.due_day === selectedCalDay
  );

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCat) return;
    const lim = Number(editLimit.replace(/\D/g, "")) || 0;
    const due = editDueDay
      ? Math.min(31, Math.max(1, Number(editDueDay)))
      : null;
    await onUpdateCategoryBudget(editingCat.id, lim, due);
    setEditingCat(null);
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await onAddCategory({
      name: newCatName.trim(),
      group_type: newCatGroup,
      monthly_limit: Number(newCatLimit.replace(/\D/g, "")) || 0,
      due_day: newCatGroup === "fixed_bill" ? 1 : null,
      icon: newCatGroup === "fixed_bill" ? "home" : "wallet",
      color: "#2F4156",
    });
    setNewCatName("");
    setShowAddCat(false);
  }

  return (
    <div className="space-y-4">
      {/* Compact Ringkasan Keuangan dengan Nuansa Watercolor */}
      <section className="card-elevated relative overflow-hidden rounded-[24px] p-4 sm:p-5">
        <Image
          src="/assets/watercolor-wash.jpg"
          alt=""
          width={900}
          height={400}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-22 mix-blend-multiply"
        />
        <Image
          src="/assets/botanical-branch.png"
          alt=""
          width={683}
          height={1086}
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-6 h-44 w-auto select-none opacity-20"
        />
        <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl text-[var(--theme-ink)] sm:text-2xl">
              Keuangan &amp;{" "}
              <span className="italic text-[var(--theme-primary)]">
                Anggaran
              </span>
            </h2>
            <p className="text-[11px] text-[var(--theme-muted)]">
              Alokasi pemasukan, tagihan wajib &amp; catatan harian
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onQuickAdd({ type: "income" })}
              className="rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-1.5 text-xs font-bold text-[var(--theme-ink)] hover:bg-[var(--theme-soft)]"
            >
              + Pemasukan
            </button>
            <button
              type="button"
              onClick={() => setShowAddCat(true)}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--theme-primary)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--theme-primary-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Anggaran
            </button>
          </div>
        </div>

        {/* 1 Kartu Terpadu (Rapi di HP, Melebar di Desktop) */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <div className="col-span-2 flex items-center justify-between rounded-2xl border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/70 px-4 py-3 sm:col-span-1 sm:block">
            <div>
              <p className="text-[11px] font-semibold text-[var(--theme-muted)]">
                Pemasukan bulan ini
              </p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[var(--theme-primary)] sm:text-xl">
                {formatRupiah(summary.totalIncome)}
              </p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[var(--theme-ink)] sm:hidden">
              Terpakai {formatCompactRupiah(summary.totalExpense)}
            </span>
          </div>

          <div className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-3">
            <p className="text-[11px] font-semibold text-[var(--theme-muted)]">
              Total target anggaran
            </p>
            <p className="mt-0.5 text-base font-extrabold tabular-nums text-[var(--theme-ink)] sm:text-xl">
              {formatCompactRupiah(summary.totalAllocated)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFE3CE] bg-[#FBF5EA] px-3.5 py-3">
            <p className="text-[11px] font-semibold text-[var(--theme-muted)]">
              {summary.unallocatedIncome >= 0
                ? "Sisa belum dialokasikan"
                : "Melebihi pemasukan"}
            </p>
            <p
              className={`mt-0.5 text-base font-extrabold tabular-nums sm:text-xl ${
                summary.unallocatedIncome >= 0
                  ? "text-[var(--theme-primary)]"
                  : "text-red-600"
              }`}
            >
              {formatCompactRupiah(summary.unallocatedIncome)}
            </p>
          </div>
        </div>

        {/* 5 Tab 1-Baris */}
        <div className="mt-4 grid grid-cols-5 gap-1 rounded-2xl bg-[var(--theme-surface-muted)] p-1 border border-[var(--theme-border)]">
          {[
            {
              id: "envelopes" as const,
              label: "Anggaran",
              icon: <TableProperties className="h-3.5 w-3.5" />,
            },
            {
              id: "accounts" as const,
              label: "Rekening",
              icon: <Landmark className="h-3.5 w-3.5" />,
            },
            {
              id: "bills" as const,
              label: "Tagihan",
              icon: <ListChecks className="h-3.5 w-3.5" />,
            },
            {
              id: "calendar" as const,
              label: "Kalender",
              icon: <Calendar className="h-3.5 w-3.5" />,
            },
            {
              id: "history" as const,
              label: "Riwayat",
              icon: <Clock className="h-3.5 w-3.5" />,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-bold transition sm:text-xs ${
                subTab === tab.id
                  ? "bg-white text-[var(--theme-primary)] shadow-2xs"
                  : "text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
              }`}
            >
              <span className="hidden sm:inline">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
        </div>
      </section>

      {/* Sub-tab: Rekening & Pengaturan Saldo */}
      {subTab === "accounts" && (
        <AccountManagerSection
          accounts={snapshot.accounts ?? []}
          onCreateAccount={onCreateAccount}
          onUpdateAccount={onUpdateAccount}
          onDeleteAccount={onDeleteAccount}
        />
      )}

      {/* Sub-tab 1: Rincian Anggaran */}
      {subTab === "envelopes" && (
        <section className="card-elevated rounded-[24px] p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg text-[var(--theme-ink)]">
              Rincian Anggaran Pengeluaran
            </h3>
            <span className="text-xs text-[var(--theme-muted)]">
              {summary.categoryStatuses.length} anggaran aktif
            </span>
          </div>

          {/* Mobile Card List */}
          <div className="space-y-2.5 md:hidden">
            {summary.categoryStatuses.map(
              ({ category, spent, remaining, percentUsed }) => {
                const isOver = remaining < 0;
                const tone = getCategorySoftTone(category.icon);
                return (
                  <div
                    key={category.id}
                    className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: tone.bg, color: tone.fg }}
                        >
                          <CategoryIcon
                            icon={category.icon}
                            className="h-4 w-4"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--theme-ink)]">
                            {category.name}
                          </p>
                          <p className="text-[11px] text-[var(--theme-muted)]">
                            {GROUP_LABELS[category.group_type]} • Pagu{" "}
                            {formatCompactRupiah(category.monthly_limit)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(category);
                            setEditLimit(String(category.monthly_limit));
                            setEditDueDay(
                              category.due_day ? String(category.due_day) : ""
                            );
                          }}
                          className="rounded-lg bg-white p-1.5 text-[var(--theme-muted)] border border-[var(--theme-border)]"
                          aria-label="Edit pagu"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onQuickAdd({
                              type: "expense",
                              categoryId: category.id,
                            })
                          }
                          className="rounded-full bg-[var(--theme-primary)] px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          + Catat
                        </button>
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="text-[var(--theme-muted)]">
                          Terpakai{" "}
                          <strong className="text-[var(--theme-ink)]">
                            {formatRupiah(spent)}
                          </strong>
                        </span>
                        <span
                          className={`font-bold tabular-nums ${
                            isOver
                              ? "text-red-600"
                              : "text-[var(--theme-primary)]"
                          }`}
                        >
                          {isOver
                            ? `Lebih ${formatCompactRupiah(Math.abs(remaining))}`
                            : `Sisa ${formatCompactRupiah(remaining)}`}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                        <div
                          className={`h-full rounded-full ${
                            isOver
                              ? "bg-red-500"
                              : percentUsed >= 80
                              ? "bg-amber-500"
                              : "bg-[var(--theme-primary)]"
                          }`}
                          style={{ width: `${Math.min(100, percentUsed)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              }
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--theme-border)] text-[11px] font-bold text-[var(--theme-muted)]">
                  <th className="pb-3">Kategori anggaran</th>
                  <th className="pb-3">Kelompok</th>
                  <th className="pb-3 text-right">Target / pagu</th>
                  <th className="pb-3 text-right">Terpakai</th>
                  <th className="pb-3 text-right">Sisa</th>
                  <th className="pb-3 pl-4">Progres</th>
                  <th className="pb-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border)]/60">
                {summary.categoryStatuses.map(
                  ({ category, spent, remaining, percentUsed }) => {
                    const isOver = remaining < 0;
                    const tone = getCategorySoftTone(category.icon);
                    return (
                      <tr
                        key={category.id}
                        className="hover:bg-[var(--theme-surface-muted)]"
                      >
                        <td className="py-3.5 pr-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                              style={{
                                backgroundColor: tone.bg,
                                color: tone.fg,
                              }}
                            >
                              <CategoryIcon
                                icon={category.icon}
                                className="h-4 w-4"
                              />
                            </span>
                            <div>
                              <p className="font-bold text-[var(--theme-ink)]">
                                {category.name}
                              </p>
                              {category.due_day && (
                                <p className="text-[10px] text-[var(--theme-muted)]">
                                  Jatuh tempo tgl {category.due_day}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-2">
                          <span className="inline-block rounded-full bg-[var(--theme-soft)]/70 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--theme-soft-text)]">
                            {GROUP_LABELS[category.group_type]}
                          </span>
                        </td>
                        <td className="py-3.5 text-right font-semibold tabular-nums text-[var(--theme-muted)]">
                          {formatRupiah(category.monthly_limit)}
                        </td>
                        <td className="py-3.5 text-right font-bold tabular-nums text-[var(--theme-ink)]">
                          {formatRupiah(spent)}
                        </td>
                        <td
                          className={`py-3.5 text-right font-extrabold tabular-nums ${
                            isOver
                              ? "text-red-600"
                              : "text-[var(--theme-primary)]"
                          }`}
                        >
                          {isOver
                            ? `-${formatRupiah(Math.abs(remaining))}`
                            : formatRupiah(remaining)}
                        </td>
                        <td className="py-3.5 pl-4">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-[var(--theme-border)]">
                              <div
                                className={`h-full rounded-full ${
                                  isOver
                                    ? "bg-red-500"
                                    : percentUsed >= 80
                                    ? "bg-amber-500"
                                    : "bg-[var(--theme-primary)]"
                                }`}
                                style={{
                                  width: `${Math.min(100, percentUsed)}%`,
                                }}
                              />
                            </div>
                            <span className="text-[10px] font-bold tabular-nums text-[var(--theme-muted)]">
                              {percentUsed}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCat(category);
                                setEditLimit(String(category.monthly_limit));
                                setEditDueDay(
                                  category.due_day
                                    ? String(category.due_day)
                                    : ""
                                );
                              }}
                              className="rounded-lg p-1.5 text-[var(--theme-muted)] hover:bg-[var(--theme-soft)]"
                              title="Edit Pagu"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onQuickAdd({
                                  type: "expense",
                                  categoryId: category.id,
                                })
                              }
                              className="rounded-full bg-[var(--theme-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--theme-soft-text)]"
                            >
                              + Catat
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Sub-tab 2: Tagihan Rutin (Mobile-optimized cards + Desktop table) */}
      {subTab === "bills" && (
        <section className="card-elevated rounded-[24px] p-4 sm:p-5">
          <p className="mb-3 text-xs text-[var(--theme-muted)]">
            Klik <strong>Tandai Lunas</strong> saat sudah dibayar — otomatis
            mencatat transaksi pengeluaran pada anggaran terkait.
          </p>

          {/* Mobile Cards */}
          <div className="space-y-2.5 md:hidden">
            {summary.categoryStatuses
              .filter((cs) => cs.category.group_type === "fixed_bill")
              .map(({ category, billPayment }) => {
                const isPaid = Boolean(billPayment?.is_paid);
                const tone = getCategorySoftTone(category.icon);
                return (
                  <div
                    key={category.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: tone.bg, color: tone.fg }}
                      >
                        <CategoryIcon
                          icon={category.icon}
                          className="h-5 w-5"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[var(--theme-ink)]">
                          {category.name}
                        </p>
                        <p className="text-xs font-extrabold tabular-nums text-[var(--theme-ink)]">
                          {formatRupiah(category.monthly_limit)}
                        </p>
                        {category.due_day && (
                          <p className="text-[10px] text-[var(--theme-muted)]">
                            Jatuh tempo tgl {category.due_day}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onToggleBillPaid(
                          category,
                          Number(category.monthly_limit)
                        )
                      }
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold whitespace-nowrap transition ${
                        isPaid
                          ? "bg-[var(--theme-soft)] text-[var(--theme-soft-text)]"
                          : "bg-[var(--theme-primary)] text-white shadow-2xs"
                      }`}
                    >
                      {isPaid ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Lunas
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5" />
                          Bayar
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--theme-border)] text-[11px] font-bold text-[var(--theme-muted)]">
                  <th className="pb-2.5">Tagihan</th>
                  <th className="pb-2.5">Jatuh tempo</th>
                  <th className="pb-2.5 text-right">Nominal</th>
                  <th className="pb-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border)]/60">
                {summary.categoryStatuses
                  .filter((cs) => cs.category.group_type === "fixed_bill")
                  .map(({ category, billPayment }) => {
                    const isPaid = Boolean(billPayment?.is_paid);
                    const tone = getCategorySoftTone(category.icon);
                    return (
                      <tr key={category.id}>
                        <td className="py-3.5 pr-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-8 w-8 items-center justify-center rounded-xl"
                              style={{
                                backgroundColor: tone.bg,
                                color: tone.fg,
                              }}
                            >
                              <CategoryIcon
                                icon={category.icon}
                                className="h-4 w-4"
                              />
                            </span>
                            <span className="font-bold text-[var(--theme-ink)]">
                              {category.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 text-[var(--theme-muted)]">
                          {category.due_day
                            ? `Setiap tgl ${category.due_day}`
                            : "-"}
                        </td>
                        <td className="py-3.5 text-right font-bold tabular-nums text-[var(--theme-ink)]">
                          {formatRupiah(category.monthly_limit)}
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onToggleBillPaid(
                                category,
                                Number(category.monthly_limit)
                              )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                              isPaid
                                ? "bg-[var(--theme-soft)] text-[var(--theme-soft-text)]"
                                : "bg-[var(--theme-primary)] text-white hover:bg-[var(--theme-primary-hover)]"
                            }`}
                          >
                            {isPaid ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Lunas
                              </>
                            ) : (
                              <>
                                <Clock className="h-3.5 w-3.5" />
                                Tandai Lunas
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Sub-tab 3: Kalender Keuangan */}
      {subTab === "calendar" && (
        <section className="card-elevated rounded-[24px] p-4 sm:p-5">
          <div className="mb-4">
            <h3 className="font-display text-xl text-[var(--theme-ink)]">
              Kalender Arus Kas &amp; Tagihan{" "}
              <span className="inline-block whitespace-nowrap italic text-[var(--theme-primary)]">
                {formatMonthLabel(monthKey)}
              </span>
            </h3>
            <p className="text-xs text-[var(--theme-muted)]">
              Pantau tanggal gajian, jatuh tempo tagihan, dan pengeluaran harian
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <MonthCalendar
                monthKey={monthKey}
                selectedDay={selectedCalDay}
                todayDay={todayDay}
                onSelectDay={setSelectedCalDay}
                compact
                renderCellContent={(cell) => {
                  const dayTx = snapshot.transactions.filter(
                    (t) => t.transaction_date === cell.dateKey
                  );
                  const hasInc = dayTx.some((t) => t.type === "income");
                  const hasExp = dayTx.some((t) => t.type === "expense");
                  const hasBill = summary.categoryStatuses.some(
                    (cs) =>
                      cs.category.group_type === "fixed_bill" &&
                      cs.category.due_day === cell.day
                  );

                  return (
                    <div className="flex items-center justify-center gap-0.5">
                      {hasBill && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#D9822B]" />
                      )}
                      {hasInc && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--theme-primary)]" />
                      )}
                      {hasExp && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#C95B48]" />
                      )}
                    </div>
                  );
                }}
              />
            </div>

            <div className="space-y-3 border-t border-[var(--theme-border)] pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-extrabold text-[var(--theme-ink)]">
                  Tanggal {selectedCalDay} {formatMonthLabel(monthKey)}
                </p>
                <button
                  type="button"
                  onClick={() => onQuickAdd({ type: "expense" })}
                  className="rounded-full bg-[var(--theme-primary)] px-3 py-1 text-[11px] font-bold text-white"
                >
                  + Catat
                </button>
              </div>

              {calDayBills.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#9A6B21]">
                    Tagihan jatuh tempo
                  </p>
                  {calDayBills.map(({ category, billPayment }) => (
                    <div
                      key={category.id}
                      className="flex items-center justify-between rounded-xl border border-[#EFE0C1] bg-[#FBF6EB] p-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[var(--theme-ink)]">
                          {category.name}
                        </p>
                        <p className="text-[11px] text-[var(--theme-muted)]">
                          {formatRupiah(category.monthly_limit)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleBillPaid(
                            category,
                            Number(category.monthly_limit)
                          )
                        }
                        className="rounded-lg border border-[var(--theme-border)] bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--theme-ink)]"
                      >
                        {billPayment?.is_paid ? "Lunas ✓" : "Bayar"}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[var(--theme-muted)]">
                  Transaksi ({calDayTx.length})
                </p>
                {calDayTx.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[var(--theme-border)] py-6 text-center text-xs text-[var(--theme-muted)]">
                    Tidak ada transaksi di tanggal ini.
                  </p>
                ) : (
                  calDayTx.map((tx) => {
                    const cat = snapshot.categories.find(
                      (c) => c.id === tx.category_id
                    );
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-2.5 text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate font-bold text-[var(--theme-ink)]">
                            {tx.title}
                          </p>
                          <p className="text-[10px] text-[var(--theme-muted)]">
                            {tx.type === "income"
                              ? "Pemasukan"
                              : cat?.name ?? "Umum"}
                          </p>
                        </div>
                        <span
                          className={`font-extrabold tabular-nums ${
                            tx.type === "income"
                              ? "text-[var(--theme-primary)]"
                              : "text-[var(--theme-ink)]"
                          }`}
                        >
                          {tx.type === "income" ? "+" : "-"}
                          {formatRupiah(tx.amount)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Sub-tab 4: Riwayat Transaksi (Mobile Cards + Desktop Table) */}
      {subTab === "history" && (
        <section className="card-elevated rounded-[24px] p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {[
                { id: "all" as const, label: "Semua" },
                { id: "expense" as const, label: "Pengeluaran" },
                { id: "income" as const, label: "Pemasukan" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTxFilter(f.id)}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold ${
                    txFilter === f.id
                      ? "bg-[var(--theme-primary)] text-white"
                      : "bg-[var(--theme-surface-muted)] text-[var(--theme-muted)]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--theme-muted)]">
              {monthTx.length} transaksi
            </span>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-2 md:hidden">
            {monthTx.map((tx) => {
              const cat = snapshot.categories.find(
                (c) => c.id === tx.category_id
              );
              const tone = cat
                ? getCategorySoftTone(cat.icon)
                : { bg: "var(--theme-soft)", fg: "var(--theme-primary)" };
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: tone.bg, color: tone.fg }}
                    >
                      <CategoryIcon
                        icon={cat?.icon ?? "wallet"}
                        className="h-4 w-4"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--theme-ink)]">
                        {tx.title}
                      </p>
                      <p className="truncate text-[10px] text-[var(--theme-muted)]">
                        {formatDateShort(tx.transaction_date)} •{" "}
                        {tx.type === "income"
                          ? "Pemasukan"
                          : cat?.name ?? "Umum"}{" "}
                        • {tx.created_by_name}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`text-xs font-extrabold tabular-nums ${
                        tx.type === "income"
                          ? "text-[var(--theme-primary)]"
                          : "text-[var(--theme-ink)]"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatRupiah(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(tx.id)}
                      className="rounded-lg p-1 text-[var(--theme-muted)] hover:text-red-600"
                      aria-label="Hapus transaksi"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {monthTx.length === 0 && (
              <p className="py-8 text-center text-xs text-[var(--theme-muted)]">
                Belum ada transaksi untuk filter ini.
              </p>
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--theme-border)] text-[11px] font-bold text-[var(--theme-muted)]">
                  <th className="pb-2.5">Tanggal</th>
                  <th className="pb-2.5">Keterangan</th>
                  <th className="pb-2.5">Anggaran</th>
                  <th className="pb-2.5">Dicatat</th>
                  <th className="pb-2.5 text-right">Nominal</th>
                  <th className="pb-2.5 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border)]/60">
                {monthTx.map((tx) => {
                  const cat = snapshot.categories.find(
                    (c) => c.id === tx.category_id
                  );
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-[var(--theme-surface-muted)]"
                    >
                      <td className="py-3 pr-2 font-medium text-[var(--theme-muted)]">
                        {formatDateShort(tx.transaction_date)}
                      </td>
                      <td className="py-3 pr-2">
                        <p className="font-bold text-[var(--theme-ink)]">
                          {tx.title}
                        </p>
                        {tx.notes && (
                          <p className="text-[10px] italic text-[var(--theme-muted)]">
                            {tx.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-2">
                        <span className="inline-block rounded-full bg-[var(--theme-soft)]/70 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--theme-soft-text)]">
                          {tx.type === "income"
                            ? "Pemasukan"
                            : cat?.name ?? "Umum"}
                        </span>
                      </td>
                      <td className="py-3 pr-2 font-semibold text-[var(--theme-primary)]">
                        {tx.created_by_name}
                      </td>
                      <td
                        className={`py-3 text-right font-extrabold tabular-nums ${
                          tx.type === "income"
                            ? "text-[var(--theme-primary)]"
                            : "text-[var(--theme-ink)]"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatRupiah(tx.amount)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="rounded-lg p-1.5 text-[var(--theme-muted)] hover:bg-red-50 hover:text-red-600"
                          title="Hapus transaksi"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal Edit Pos (Centered via ModalPortal agar tidak tertimpa header) */}
      {editingCat && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => setEditingCat(null)}
          >
            <form
              onSubmit={handleSaveEdit}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg text-[var(--theme-ink)]">
                  Atur Pagu: {editingCat.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="rounded-full p-1 text-[var(--theme-muted)] hover:bg-[var(--theme-surface-muted)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                  Anggaran per bulan (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editLimit}
                  onChange={(e) => setEditLimit(e.target.value)}
                  className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[var(--theme-primary)]"
                />
              </div>
              {editingCat.group_type === "fixed_bill" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                    Tanggal jatuh tempo (1–31)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={editDueDay}
                    onChange={(e) => setEditDueDay(e.target.value)}
                    className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
                  />
                </div>
              )}
              <button
                type="submit"
                className="w-full rounded-2xl bg-[var(--theme-primary)] py-3 text-sm font-bold text-white hover:bg-[var(--theme-primary-hover)]"
              >
                Simpan Perubahan
              </button>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* Modal Tambah Pos Baru (Centered via ModalPortal) */}
      {showAddCat && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => setShowAddCat(false)}
          >
            <form
              onSubmit={handleCreateCategory}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg text-[var(--theme-ink)]">
                  Tambah Anggaran Baru
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddCat(false)}
                  className="rounded-full p-1 text-[var(--theme-muted)] hover:bg-[var(--theme-surface-muted)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                  Nama anggaran
                </label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Misal: Popok / Susu Anak / Gas Elpiji"
                  className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                  Kelompok anggaran
                </label>
                <select
                  value={newCatGroup}
                  onChange={(e) =>
                    setNewCatGroup(e.target.value as CategoryGroupType)
                  }
                  className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
                >
                  <option value="fixed_bill">Tagihan Wajib &amp; Rutin</option>
                  <option value="living">Kebutuhan Harian &amp; Dapur</option>
                  <option value="sinking_fund">Dana Cadangan / Tabungan</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                  Target anggaran bulanan (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={newCatLimit}
                  onChange={(e) => setNewCatLimit(e.target.value)}
                  className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[var(--theme-primary)]"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-2xl bg-[var(--theme-primary)] py-3 text-sm font-bold text-white hover:bg-[var(--theme-primary-hover)]"
              >
                Tambahkan Anggaran
              </button>
            </form>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
