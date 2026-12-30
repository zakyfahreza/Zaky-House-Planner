"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Calendar,
  CalendarDays,
  Check,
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
import { DatePickerField } from "@/components/DatePickerField";
import { ResponsiveModalShell } from "@/components/ModalPortal";
import { MonthCalendar } from "@/components/MonthCalendar";
import type { MonthlyBudgetSummary } from "@/lib/budget";
import {
  formatCompactRupiah,
  formatDateShort,
  formatMonthLabel,
  formatRupiah,
  getCurrentPlanDay,
  getTodayDateString,
  shiftMonthKey,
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
    dueDay: number | null,
    name?: string,
    groupType?: CategoryGroupType
  ) => Promise<void>;
  onAddCategory: (input: {
    name: string;
    group_type: CategoryGroupType;
    monthly_limit: number;
    due_day: number | null;
    icon: string;
    color: string;
  }) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onDeleteTransaction: (txId: string) => Promise<void>;
  onToggleBillPaid: (category: BudgetCategory, amount: number) => Promise<void>;
  onPayMultiMonthBill: (input: {
    category: BudgetCategory;
    monthKeys: string[];
    totalAmount: number;
    transactionDate: string;
    accountId?: string | null;
    notes?: string;
  }) => Promise<void>;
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
  onDeleteCategory,
  onDeleteTransaction,
  onToggleBillPaid,
  onPayMultiMonthBill,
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
  const [confirmDeleteCat, setConfirmDeleteCat] =
    useState<BudgetCategory | null>(null);
  const [deletingCat, setDeletingCat] = useState(false);
  const [editName, setEditName] = useState("");
  const [editGroup, setEditGroup] = useState<CategoryGroupType>("living");
  const [editLimit, setEditLimit] = useState("");
  const [editDueDay, setEditDueDay] = useState("");

  const [multiBillCat, setMultiBillCat] = useState<BudgetCategory | null>(null);
  const [multiBillMonths, setMultiBillMonths] = useState<string[]>([]);
  const [multiBillAmount, setMultiBillAmount] = useState("");
  const [multiBillDate, setMultiBillDate] = useState(getTodayDateString());
  const [multiBillAccountId, setMultiBillAccountId] = useState("");
  const [multiBillNotes, setMultiBillNotes] = useState("");
  const [savingMultiBill, setSavingMultiBill] = useState(false);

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

  function openEditCategoryModal(category: BudgetCategory) {
    setEditingCat(category);
    setEditName(category.name);
    setEditGroup(category.group_type);
    setEditLimit(String(category.monthly_limit));
    setEditDueDay(category.due_day ? String(category.due_day) : "");
  }

  function openMultiMonthBillModal(category: BudgetCategory) {
    const prevMonth = shiftMonthKey(monthKey, -1);
    const prevPaid = snapshot.billPayments.some(
      (b) =>
        b.category_id === category.id &&
        b.month_key === prevMonth &&
        b.is_paid
    );
    const curPaid = snapshot.billPayments.some(
      (b) =>
        b.category_id === category.id && b.month_key === monthKey && b.is_paid
    );
    const initialMonths = !prevPaid
      ? [prevMonth, monthKey]
      : !curPaid
      ? [monthKey, shiftMonthKey(monthKey, 1)]
      : [shiftMonthKey(monthKey, 1), shiftMonthKey(monthKey, 2)];

    setMultiBillCat(category);
    setMultiBillMonths(initialMonths);
    setMultiBillAmount(
      String(Math.round(Number(category.monthly_limit) * initialMonths.length))
    );
    setMultiBillDate(getTodayDateString());
    const primaryAcc =
      (snapshot.accounts ?? []).find((a) => a.is_primary)?.id ??
      (snapshot.accounts ?? [])[0]?.id ??
      "";
    setMultiBillAccountId(primaryAcc);
    setMultiBillNotes("");
  }

  function applyMultiBillMonths(nextMonths: string[], cat: BudgetCategory) {
    const sorted = Array.from(new Set(nextMonths)).sort();
    setMultiBillMonths(sorted);
    if (sorted.length > 0) {
      setMultiBillAmount(
        String(Math.round(Number(cat.monthly_limit) * sorted.length))
      );
    }
  }

  async function handleSubmitMultiBill(e: React.FormEvent) {
    e.preventDefault();
    if (!multiBillCat || multiBillMonths.length === 0) return;
    const totalAmt = Number(multiBillAmount.replace(/\D/g, "")) || 0;
    setSavingMultiBill(true);
    try {
      await onPayMultiMonthBill({
        category: multiBillCat,
        monthKeys: multiBillMonths,
        totalAmount: totalAmt,
        transactionDate: multiBillDate,
        accountId: multiBillAccountId || null,
        notes: multiBillNotes,
      });
      setMultiBillCat(null);
    } finally {
      setSavingMultiBill(false);
    }
  }

  async function handleConfirmDeleteCategory() {
    if (!confirmDeleteCat) return;
    setDeletingCat(true);
    try {
      await onDeleteCategory(confirmDeleteCat.id);
      if (editingCat?.id === confirmDeleteCat.id) {
        setEditingCat(null);
      }
      setConfirmDeleteCat(null);
    } finally {
      setDeletingCat(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCat) return;
    const cleanName = editName.trim() || editingCat.name;
    const lim = Number(editLimit.replace(/\D/g, "")) || 0;
    const due =
      editGroup === "fixed_bill" && editDueDay
        ? Math.min(31, Math.max(1, Number(editDueDay)))
        : null;
    await onUpdateCategoryBudget(editingCat.id, lim, due, cleanName, editGroup);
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
              Total anggaran bulanan
            </p>
            <p className="mt-0.5 text-base font-extrabold tabular-nums text-[var(--theme-ink)] sm:text-xl">
              {formatCompactRupiah(summary.totalAllocated)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFE3CE] bg-[#FBF5EA] px-3.5 py-3">
            <p className="text-[11px] font-semibold text-[var(--theme-muted)]">
              {summary.unallocatedIncome >= 0
                ? "Belum dialokasikan"
                : "Anggaran melebihi pemasukan"}
            </p>
            <p
              className={`mt-0.5 text-base font-extrabold tabular-nums sm:text-xl ${
                summary.unallocatedIncome >= 0
                  ? "text-[var(--theme-primary)]"
                  : "text-red-600"
              }`}
            >
              {summary.unallocatedIncome >= 0
                ? formatCompactRupiah(summary.unallocatedIncome)
                : `Kurang ${formatCompactRupiah(Math.abs(summary.unallocatedIncome))}`}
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
                            {GROUP_LABELS[category.group_type]} • Anggaran{" "}
                            {formatCompactRupiah(category.monthly_limit)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditCategoryModal(category)}
                          className="rounded-lg bg-white p-1.5 text-[var(--theme-muted)] border border-[var(--theme-border)]"
                          aria-label="Edit nama & pagu anggaran"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCat(category)}
                          className="rounded-lg bg-white p-1.5 text-[var(--theme-muted)] border border-[var(--theme-border)] hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          aria-label="Hapus anggaran"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[var(--theme-muted)]">
                          Dipakai{" "}
                          <strong className="text-[var(--theme-ink)]">
                            {formatRupiah(spent)}
                          </strong>
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
                            isOver
                              ? "bg-red-50 text-red-600"
                              : percentUsed >= 80
                              ? "bg-amber-50 text-amber-700"
                              : "bg-[var(--theme-soft)] text-[var(--theme-soft-text)]"
                          }`}
                        >
                          {isOver
                            ? `Lebih ${formatCompactRupiah(Math.abs(remaining))}`
                            : remaining === 0
                            ? "Pas terpakai"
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
                  <th className="pb-3 text-right">Anggaran / bln</th>
                  <th className="pb-3 text-right">Sudah dipakai</th>
                  <th className="pb-3 text-right">Status &amp; sisa</th>
                  <th className="pb-3 pl-4">Pemakaian</th>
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
                        <td className="py-3.5 text-right">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                              isOver
                                ? "bg-red-50 text-red-600"
                                : remaining === 0
                                ? "bg-[var(--theme-surface-muted)] text-[var(--theme-muted)]"
                                : "bg-[var(--theme-soft)]/80 text-[var(--theme-primary)]"
                            }`}
                          >
                            {isOver
                              ? `Lebih ${formatRupiah(Math.abs(remaining))}`
                              : remaining === 0
                              ? "Pas terpakai"
                              : `Sisa ${formatRupiah(remaining)}`}
                          </span>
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
                            <span
                              className={`text-[10px] font-bold tabular-nums ${
                                isOver
                                  ? "text-red-600"
                                  : percentUsed >= 80
                                  ? "text-amber-700"
                                  : "text-[var(--theme-muted)]"
                              }`}
                            >
                              {isOver
                                ? "Melebihi"
                                : percentUsed >= 80
                                ? `${percentUsed}%`
                                : "Aman"}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditCategoryModal(category)}
                              className="rounded-lg p-1.5 text-[var(--theme-muted)] hover:bg-[var(--theme-soft)]"
                              title="Edit Nama & Pagu"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCat(category)}
                              className="rounded-lg p-1.5 text-[var(--theme-muted)] hover:bg-red-50 hover:text-red-600"
                              title="Hapus Anggaran"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
            Klik <strong>Bayar</strong> untuk 1 bulan ini, atau gunakan{" "}
            <strong>Multi-Bulan</strong> jika ingin melunasi tunggakan maupun
            membayar 2–3 bulan sekaligus.
          </p>

          {/* Mobile Cards */}
          <div className="space-y-2.5 md:hidden">
            {summary.categoryStatuses
              .filter((cs) => cs.category.group_type === "fixed_bill")
              .map(({ category, billPayment }) => {
                const isPaid = Boolean(billPayment?.is_paid);
                const tone = getCategorySoftTone(category.icon);
                const futurePaidCount = snapshot.billPayments.filter(
                  (bp) =>
                    bp.category_id === category.id &&
                    bp.is_paid &&
                    bp.month_key > monthKey
                ).length;
                const prevUnpaid = !snapshot.billPayments.some(
                  (bp) =>
                    bp.category_id === category.id &&
                    bp.month_key === shiftMonthKey(monthKey, -1) &&
                    bp.is_paid
                );
                return (
                  <div
                    key={category.id}
                    className="space-y-2.5 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2.5">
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
                            <span className="font-medium text-[var(--theme-muted)]">
                              /bln
                            </span>
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--theme-muted)]">
                            {category.due_day && (
                              <span>Jatuh tempo tgl {category.due_day}</span>
                            )}
                            {futurePaidCount > 0 && (
                              <span className="rounded-full bg-[var(--theme-soft)] px-2 py-0.5 font-bold text-[var(--theme-soft-text)]">
                                +{futurePaidCount} bln depan lunas
                              </span>
                            )}
                            {prevUnpaid && !isPaid && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                                Cek bln lalu
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditCategoryModal(category)}
                        className="rounded-lg border border-[var(--theme-border)] bg-white p-1.5 text-[var(--theme-muted)]"
                        aria-label="Edit nama & nominal tagihan"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openMultiMonthBillModal(category)}
                        className="inline-flex items-center justify-center gap-1 rounded-full border border-[var(--theme-soft-strong)] bg-white px-3 py-2 text-xs font-bold text-[var(--theme-soft-text)] transition hover:bg-[var(--theme-soft)]"
                      >
                        <CalendarDays className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                        Multi-Bulan
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleBillPaid(
                            category,
                            Number(category.monthly_limit)
                          )
                        }
                        className={`inline-flex items-center justify-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold whitespace-nowrap transition ${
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
                  </div>
                );
              })}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--theme-border)] text-[11px] font-bold text-[var(--theme-muted)]">
                  <th className="pb-2.5">Tagihan &amp; Cicilan</th>
                  <th className="pb-2.5">Jatuh tempo</th>
                  <th className="pb-2.5 text-right">Nominal / bln</th>
                  <th className="pb-2.5 text-right">Status &amp; Pembayaran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border)]/60">
                {summary.categoryStatuses
                  .filter((cs) => cs.category.group_type === "fixed_bill")
                  .map(({ category, billPayment }) => {
                    const isPaid = Boolean(billPayment?.is_paid);
                    const tone = getCategorySoftTone(category.icon);
                    const futurePaidCount = snapshot.billPayments.filter(
                      (bp) =>
                        bp.category_id === category.id &&
                        bp.is_paid &&
                        bp.month_key > monthKey
                    ).length;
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
                            <div>
                              <span className="font-bold text-[var(--theme-ink)]">
                                {category.name}
                              </span>
                              {futurePaidCount > 0 && (
                                <span className="ml-2 inline-block rounded-full bg-[var(--theme-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--theme-soft-text)]">
                                  +{futurePaidCount} bln depan lunas
                                </span>
                              )}
                            </div>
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
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditCategoryModal(category)}
                              className="rounded-lg border border-[var(--theme-border)] bg-white p-1.5 text-[var(--theme-muted)] hover:bg-[var(--theme-soft)]"
                              title="Edit nama & nominal"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openMultiMonthBillModal(category)}
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--theme-soft-strong)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--theme-soft-text)] transition hover:bg-[var(--theme-soft)]"
                            >
                              <CalendarDays className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                              Multi-Bulan
                            </button>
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
                          </div>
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

      {/* Modal Edit Pos (Centered & Keyboard-Safe) */}
      {editingCat && (
        <ResponsiveModalShell onClose={() => setEditingCat(null)}>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg text-[var(--theme-ink)]">
                    Edit Pengeluaran &amp; Anggaran
                  </h3>
                  <p className="text-[11px] text-[var(--theme-muted)]">
                    Sesuaikan nama, kelompok, pagu &amp; jatuh tempo
                  </p>
                </div>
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
                  Nama pengeluaran / anggaran
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Misal: Cicilan Motor / Kontrakan"
                  className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[var(--theme-primary)]"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
                  Kelompok pengeluaran
                </label>
                <select
                  value={editGroup}
                  onChange={(e) =>
                    setEditGroup(e.target.value as CategoryGroupType)
                  }
                  className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
                >
                  <option value="fixed_bill">Tagihan Wajib &amp; Cicilan</option>
                  <option value="living">Kebutuhan Harian &amp; Dapur</option>
                  <option value="sinking_fund">Dana Cadangan / Tabungan</option>
                </select>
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
              {editGroup === "fixed_bill" && (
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
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const target = editingCat;
                    setEditingCat(null);
                    setConfirmDeleteCat(target);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" />
                  Hapus
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-2xl bg-[var(--theme-primary)] py-3 text-sm font-bold text-white hover:bg-[var(--theme-primary-hover)]"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
        </ResponsiveModalShell>
      )}

      {/* Modal Konfirmasi Hapus Anggaran */}
      {confirmDeleteCat && (
        <ResponsiveModalShell
          onClose={() => setConfirmDeleteCat(null)}
          maxWidthClass="max-w-sm"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg text-[var(--theme-ink)]">
                  Hapus Anggaran?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--theme-muted)]">
                  Anggaran <strong>{confirmDeleteCat.name}</strong> akan
                  dihapus dari daftar. Catatan transaksi lama tetap aman
                  tersimpan di riwayat sebagai kategori <strong>Umum</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteCat(null)}
                className="rounded-full p-1 text-[var(--theme-muted)] hover:bg-[var(--theme-surface-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteCat(null)}
                className="flex-1 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] py-2.5 text-xs font-bold text-[var(--theme-muted)]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingCat}
                onClick={handleConfirmDeleteCategory}
                className="flex-1 rounded-2xl bg-red-600 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-red-700 disabled:opacity-60"
              >
                {deletingCat ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </ResponsiveModalShell>
      )}

      {/* Modal Bayar Multi-Bulan / Tunggakan Cicilan */}
      {multiBillCat && (
        <ResponsiveModalShell
          onClose={() => setMultiBillCat(null)}
          maxWidthClass="max-w-lg"
        >
          <form onSubmit={handleSubmitMultiBill} className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-handwriting text-xs text-[var(--theme-primary)]">
                  Bayar Sekaligus / Pelunasan Tunggakan
                </p>
                <h3 className="font-display text-xl text-[var(--theme-ink)]">
                  {multiBillCat.name}
                </h3>
                <p className="text-[11px] text-[var(--theme-muted)]">
                  Tarif normal {formatRupiah(multiBillCat.monthly_limit)}/bulan
                  — pilih bulan yang ingin dilunasi sekaligus
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMultiBillCat(null)}
                className="rounded-full p-1.5 text-[var(--theme-muted)] hover:bg-[var(--theme-surface-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tombol Pintasan Cepat */}
            <div className="flex flex-wrap gap-1.5">
              {[
                {
                  label: "Tunggakan 1 Bln + Bulan Ini (2 Bln)",
                  months: [shiftMonthKey(monthKey, -1), monthKey],
                },
                {
                  label: "2 Bulan ke Depan",
                  months: [monthKey, shiftMonthKey(monthKey, 1)],
                },
                {
                  label: "3 Bulan Sekaligus",
                  months: [
                    monthKey,
                    shiftMonthKey(monthKey, 1),
                    shiftMonthKey(monthKey, 2),
                  ],
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    applyMultiBillMonths(preset.months, multiBillCat)
                  }
                  className="rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/70 px-3 py-1 text-[11px] font-bold text-[var(--theme-soft-text)] hover:bg-[var(--theme-soft)]"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Pilih Bulan Manual (-2 .. +3) */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[var(--theme-muted)]">
                Bulan yang dibayar ({multiBillMonths.length} bulan dipilih)
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[-2, -1, 0, 1, 2, 3].map((offset) => {
                  const mk = shiftMonthKey(monthKey, offset);
                  const selected = multiBillMonths.includes(mk);
                  const alreadyPaid = snapshot.billPayments.some(
                    (bp) =>
                      bp.category_id === multiBillCat.id &&
                      bp.month_key === mk &&
                      bp.is_paid
                  );
                  return (
                    <button
                      key={mk}
                      type="button"
                      onClick={() => {
                        const next = selected
                          ? multiBillMonths.filter((m) => m !== mk)
                          : [...multiBillMonths, mk];
                        applyMultiBillMonths(next, multiBillCat);
                      }}
                      className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                        selected
                          ? "border-[var(--theme-primary)] bg-[var(--theme-soft)] text-[var(--theme-ink)]"
                          : "border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-muted)]"
                      }`}
                    >
                      <span className="min-w-0 truncate">
                        {formatMonthLabel(mk)}
                        {alreadyPaid && (
                          <span className="block text-[9px] font-semibold text-[var(--theme-primary)]">
                            Sudah lunas
                          </span>
                        )}
                      </span>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white"
                            : "border-[var(--theme-border)] bg-white"
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                  Total dibayar (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={
                    multiBillAmount
                      ? (
                          Number(multiBillAmount.replace(/\D/g, "")) || 0
                        ).toLocaleString("id-ID")
                      : ""
                  }
                  onChange={(e) => setMultiBillAmount(e.target.value)}
                  className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm font-extrabold tabular-nums outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                  Tanggal bayar
                </label>
                <DatePickerField
                  value={multiBillDate}
                  onChange={setMultiBillDate}
                  ariaLabel="Tanggal bayar cicilan"
                />
              </div>
            </div>

            {(snapshot.accounts ?? []).length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[var(--theme-muted)]">
                  Ambil dari rekening / dompet
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(snapshot.accounts ?? []).map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setMultiBillAccountId(acc.id)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                        multiBillAccountId === acc.id
                          ? "border-[var(--theme-primary)] bg-[var(--theme-soft)] text-[var(--theme-soft-text)]"
                          : "border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-muted)]"
                      }`}
                    >
                      {acc.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={multiBillNotes}
                onChange={(e) => setMultiBillNotes(e.target.value)}
                placeholder="Misal: Pelunasan tunggakan bulan lalu + bulan ini"
                className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingMultiBill || multiBillMonths.length === 0}
              className="w-full rounded-2xl bg-[var(--theme-primary)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
            >
              {savingMultiBill
                ? "Menyimpan..."
                : `Catat & Tandai Lunas (${multiBillMonths.length} Bulan)`}
            </button>
          </form>
        </ResponsiveModalShell>
      )}

      {/* Modal Tambah Pos Baru (Centered & Keyboard-Safe) */}
      {showAddCat && (
        <ResponsiveModalShell onClose={() => setShowAddCat(false)}>
            <form onSubmit={handleCreateCategory} className="space-y-4">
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
        </ResponsiveModalShell>
      )}
    </div>
  );
}
