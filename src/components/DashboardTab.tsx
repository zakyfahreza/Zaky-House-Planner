"use client";

import Image from "next/image";
import { useState } from "react";
import {
  BellRing,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Fuel,
  Moon,
  Plus,
  ShoppingBasket,
  Sparkles,
  Sun,
  Wallet,
} from "lucide-react";
import { CategoryIcon, getCategorySoftTone } from "@/components/CategoryIcon";
import { MonthCalendar } from "@/components/MonthCalendar";
import type { MonthlyBudgetSummary } from "@/lib/budget";
import {
  formatCompactRupiah,
  formatDateShort,
  formatMonthLabel,
  formatRupiah,
  formatSharedBaseNote,
  getCurrentPlanDay,
} from "@/lib/format";
import type {
  BudgetCategory,
  MealPlanItem,
  PlannerSnapshot,
  TransactionType,
} from "@/types/planner";

interface DashboardTabProps {
  snapshot: PlannerSnapshot;
  summary: MonthlyBudgetSummary;
  monthKey: string;
  heroSubtitle?: string;
  onNavigate: (
    tab:
      | "dashboard"
      | "budget"
      | "reminders"
      | "meals"
      | "grocery"
      | "settings"
  ) => void;
  onQuickAdd: (opts?: {
    type?: TransactionType;
    categoryId?: string | null;
  }) => void;
  onToggleBillPaid: (category: BudgetCategory, amount: number) => Promise<void>;
  onOpenRecipe: (meal: MealPlanItem) => void;
  onToggleReminderDone?: (id: string) => Promise<void>;
}

export function DashboardTab({
  snapshot,
  summary,
  monthKey,
  heroSubtitle,
  onNavigate,
  onQuickAdd,
  onToggleBillPaid,
  onOpenRecipe,
  onToggleReminderDone,
}: DashboardTabProps) {
  const todayDay = getCurrentPlanDay();
  const [selectedDay, setSelectedDay] = useState<number>(todayDay);

  const monthMeals = snapshot.mealPlans.filter(
    (m) => m.plan_month === monthKey
  );
  const cookedCount = monthMeals.filter((m) => m.is_cooked).length;

  const fixedBills = summary.categoryStatuses.filter(
    (cs) => cs.category.group_type === "fixed_bill"
  );
  const paidBillsCount = fixedBills.filter(
    (b) => b.billPayment?.is_paid
  ).length;

  const kitchenSpent = summary.categoryStatuses
    .filter(
      (cs) =>
        cs.category.name.toLowerCase().includes("sayur") ||
        cs.category.name.toLowerCase().includes("makan")
    )
    .reduce((acc, cs) => acc + cs.spent, 0);

  const motorSpent = summary.categoryStatuses
    .filter(
      (cs) =>
        cs.category.name.toLowerCase().includes("bensin") ||
        cs.category.name.toLowerCase().includes("servis")
    )
    .reduce((acc, cs) => acc + cs.spent, 0);

  const spentRatio =
    summary.totalIncome > 0
      ? Math.min(
          100,
          Math.round((summary.totalExpense / summary.totalIncome) * 100)
        )
      : 0;

  const selectedDateKey = `${monthKey}-${String(selectedDay).padStart(2, "0")}`;
  const selectedPagi = monthMeals.find(
    (m) => m.day_number === selectedDay && m.slot === "pagi"
  );
  const selectedMalam = monthMeals.find(
    (m) => m.day_number === selectedDay && m.slot === "malam"
  );
  const selectedBillsDue = fixedBills.filter(
    (b) => b.category.due_day === selectedDay
  );
  const selectedDayTx = snapshot.transactions.filter(
    (t) => t.transaction_date === selectedDateKey
  );
  const selectedDayReminders = (snapshot.reminders ?? []).filter(
    (r) => r.reminder_date === selectedDateKey
  );
  const upcomingReminders = [...(snapshot.reminders ?? [])]
    .filter((r) => !r.is_done)
    .sort((a, b) => a.reminder_date.localeCompare(b.reminder_date))
    .slice(0, 4);

  const firstName = snapshot.currentUser.full_name.split(" ")[0];

  const recentTx = snapshot.transactions
    .filter((t) => t.transaction_date.startsWith(monthKey))
    .slice(0, 6);

  return (
    <div className="space-y-5">
      {/* 1. Hero Banner dengan Aset Watercolor & Botanical Asli */}
      <section
        className="card-elevated relative overflow-hidden rounded-[26px] p-5 sm:p-7"
        style={{
          backgroundImage:
            "linear-gradient(125deg, var(--theme-hero-from) 0%, var(--theme-hero-via) 52%, var(--theme-hero-to) 100%)",
        }}
      >
        {/* Lapisan tekstur watercolor lembut */}
        <Image
          src="/assets/watercolor-wash.jpg"
          alt=""
          width={900}
          height={400}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-25 mix-blend-multiply"
          priority
        />

        {/* Buket bunga & daun watercolor utama di sisi kanan */}
        <Image
          src="/assets/botanical-blossom.png"
          alt=""
          width={795}
          height={943}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 -right-6 h-52 w-auto select-none opacity-35 sm:-bottom-10 sm:right-2 sm:h-64 sm:opacity-80 lg:right-4 lg:h-72 lg:opacity-95"
          priority
        />

        {/* Aksen ranting halus di sudut kiri atas */}
        <Image
          src="/assets/botanical-line.png"
          alt=""
          width={333}
          height={683}
          aria-hidden="true"
          className="pointer-events-none absolute -left-4 -top-6 hidden h-40 w-auto -rotate-12 select-none opacity-25 sm:block"
        />

        <div className="relative z-10 flex flex-col gap-4 lg:max-w-[72%]">
          <div>
            <p className="font-handwriting text-sm text-[var(--theme-secondary)]">
              {formatMonthLabel(monthKey)} • Hari ke-{todayDay}
            </p>
            <h2 className="mt-0.5 font-display text-2xl text-[var(--theme-ink)] sm:text-3xl">
              Selamat datang,{" "}
              <span className="italic text-[var(--theme-primary)]">
                {firstName}.
              </span>
            </h2>
            <p className="mt-1 text-xs text-[var(--theme-muted)]">
              {heroSubtitle ||
                "Kelola pemasukan, anggaran tagihan, dan menu 30 hari keluarga dalam satu halaman tenang."}
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--theme-border)] bg-white/95 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold text-[var(--theme-muted)]">
                Saldo aman dibelanjakan (setelah tagihan wajib)
              </p>
              <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-[var(--theme-dark)] sm:text-3xl">
                {formatRupiah(summary.safeToSpend)}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--theme-muted)]">
                <span>
                  Pemasukan{" "}
                  <strong className="text-[var(--theme-ink)]">
                    {formatCompactRupiah(summary.totalIncome)}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Terpakai{" "}
                  <strong className="text-[var(--theme-ink)]">
                    {formatCompactRupiah(summary.totalExpense)} ({spentRatio}%)
                  </strong>
                </span>
                {(snapshot.accounts ?? []).length > 0 && (
                  <>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => onNavigate("budget")}
                      className="inline-flex items-center gap-1 font-bold text-[var(--theme-primary)] hover:underline"
                    >
                      Saldo rekening{" "}
                      {formatCompactRupiah(
                        (snapshot.accounts ?? []).reduce(
                          (sum, a) => sum + Number(a.balance),
                          0
                        )
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onQuickAdd({ type: "expense" })}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-primary)] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--theme-primary-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => onQuickAdd({ type: "income" })}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-border)] bg-white px-4 py-2.5 text-xs font-bold text-[var(--theme-ink)] transition hover:bg-[var(--theme-soft)]"
              >
                + Pemasukan
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Kalender Perencanaan & Agenda dengan Latar Watercolor Botanical */}
      <section className="card-elevated relative overflow-hidden rounded-[24px] p-5">
        <Image
          src="/assets/watercolor-wash.jpg"
          alt=""
          width={900}
          height={600}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-22 mix-blend-multiply"
        />
        <Image
          src="/assets/botanical-olive.png"
          alt=""
          width={513}
          height={947}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-4 hidden h-56 w-auto select-none opacity-15 lg:block"
        />

        <div className="relative z-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl text-[var(--theme-ink)]">
                Kalender Perencanaan{" "}
                <span className="inline-block whitespace-nowrap italic text-[var(--theme-primary)]">
                  {formatMonthLabel(monthKey)}
                </span>
              </h3>
              <p className="font-handwriting text-xs text-[var(--theme-muted)]">
                Klik tanggal untuk melihat menu masak, tagihan &amp; agenda
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 rounded-full border border-white/80 bg-white/80 px-3 py-1 text-[11px] font-medium text-[var(--theme-muted)] backdrop-blur-xs">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[var(--theme-primary)]" />{" "}
                Menu
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#D9822B]" /> Tagihan
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[var(--theme-secondary)]" />{" "}
                Transaksi
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#8A56AC]" /> Agenda
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <MonthCalendar
                monthKey={monthKey}
                selectedDay={selectedDay}
                todayDay={todayDay}
                onSelectDay={setSelectedDay}
                compact
                renderCellContent={(cell) => {
                  const hasMeal = monthMeals.some(
                    (m) => m.day_number === cell.day
                  );
                  const hasBill = fixedBills.some(
                    (b) => b.category.due_day === cell.day
                  );
                  const hasTx = snapshot.transactions.some(
                    (t) => t.transaction_date === cell.dateKey
                  );
                  const hasRem = (snapshot.reminders ?? []).some(
                    (r) => r.reminder_date === cell.dateKey && !r.is_done
                  );
                  return (
                    <div className="flex items-center justify-center gap-0.5">
                      {hasMeal && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--theme-primary)]" />
                      )}
                      {hasBill && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#D9822B]" />
                      )}
                      {hasTx && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--theme-secondary)]" />
                      )}
                      {hasRem && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#8A56AC]" />
                      )}
                    </div>
                  );
                }}
              />
            </div>

            <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--theme-soft-strong)]/80 bg-white/88 p-4 shadow-2xs backdrop-blur-xs lg:col-span-6">
              <Image
                src="/assets/botanical-line.png"
                alt=""
                width={333}
                height={683}
                aria-hidden="true"
                className="pointer-events-none -right-4 -top-6 absolute h-32 w-auto select-none opacity-10"
              />

              <div className="relative z-10 space-y-3">
                <div className="flex items-start justify-between gap-3 border-b border-[var(--theme-border)]/70 pb-3">
                  <div className="min-w-0">
                    <p className="font-handwriting text-sm text-[var(--theme-primary)]">
                      Menu &amp; catatan hari pilihan
                    </p>
                    <h4 className="mt-0.5 font-display text-lg leading-snug text-[var(--theme-ink)]">
                      {selectedDay}{" "}
                      <span className="inline-block whitespace-nowrap">
                        {formatMonthLabel(monthKey)}
                      </span>
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate("reminders")}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/85 px-3 py-1.5 text-[11px] font-bold text-[var(--theme-soft-text)] transition hover:bg-[var(--theme-soft)]"
                  >
                    <span>Agenda</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>

                {selectedPagi?.shared_base_note && (
                  <div className="rounded-2xl border border-[var(--theme-soft-strong)]/85 bg-gradient-to-r from-[var(--theme-soft)]/80 via-[#F2F7F3] to-white px-3.5 py-2.5 text-xs leading-relaxed text-[var(--theme-soft-text)]">
                    <span className="inline-flex items-center gap-1 font-bold text-[var(--theme-dark)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                      Belanja pagi:
                    </span>{" "}
                    {formatSharedBaseNote(selectedPagi.shared_base_note)}
                  </div>
                )}

                <div className="space-y-2.5">
                  {[
                    {
                      slotLabel: "Masak pagi / siang",
                      icon: <Sun className="h-3.5 w-3.5 text-amber-600" />,
                      badgeBg: "bg-[#FBF3DF] text-[#9A6B21]",
                      meal: selectedPagi,
                      tintCls:
                        "bg-gradient-to-br from-[#FBF7ED]/95 via-white to-[var(--theme-soft)]/35",
                    },
                    {
                      slotLabel: "Masak malam / sore",
                      icon: <Moon className="h-3.5 w-3.5 text-[var(--theme-primary)]" />,
                      badgeBg:
                        "bg-[var(--theme-soft)] text-[var(--theme-soft-text)]",
                      meal: selectedMalam,
                      tintCls:
                        "bg-gradient-to-br from-[var(--theme-soft)]/55 via-white to-[#F7F6F1]",
                    },
                  ].map(({ slotLabel, icon, badgeBg, meal, tintCls }) =>
                    meal ? (
                      <button
                        key={meal.id}
                        type="button"
                        onClick={() => onOpenRecipe(meal)}
                        className={`group block w-full rounded-2xl border border-[var(--theme-border)] px-3.5 py-3 text-left shadow-2xs transition hover:border-[var(--theme-primary)] hover:shadow-xs ${tintCls}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeBg}`}
                          >
                            {icon}
                            <span>{slotLabel}</span>
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--theme-border)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--theme-primary)] shadow-2xs transition group-hover:border-[var(--theme-primary)] group-hover:bg-[var(--theme-soft)]/40">
                            <ChefHat className="h-3 w-3" />
                            Resep
                          </span>
                        </div>
                        <p className="mt-2 text-[13px] font-bold leading-snug text-[var(--theme-ink)]">
                          {meal.dish_title}
                        </p>
                      </button>
                    ) : null
                  )}
                </div>

                {selectedBillsDue.length > 0 && (
                  <div className="space-y-1.5 pt-0.5">
                    <p className="text-[11px] font-bold text-[#9A6B21]">
                      Tagihan jatuh tempo
                    </p>
                    {selectedBillsDue.map(({ category, billPayment }) => (
                      <div
                        key={category.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#EFE0C1] bg-[#FBF6EB]/90 px-3 py-2 text-xs"
                      >
                        <span className="font-bold leading-snug text-[var(--theme-ink)]">
                          {category.name} ({formatRupiah(category.monthly_limit)})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBillPaid(
                              category,
                              Number(category.monthly_limit)
                            )
                          }
                          className="shrink-0 whitespace-nowrap rounded-full border border-[var(--theme-border)] bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--theme-ink)]"
                        >
                          {billPayment?.is_paid ? "Lunas ✓" : "Bayar"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selectedDayReminders.length > 0 && (
                  <div className="space-y-1.5 pt-0.5">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--theme-soft-text)]">
                      <BellRing className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                      Pengingat agenda tanggal ini
                    </p>
                    {selectedDayReminders.map((rem) => (
                      <div
                        key={rem.id}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--theme-soft-strong)]/80 bg-[var(--theme-surface-muted)] px-3 py-2 text-xs"
                      >
                        {onToggleReminderDone ? (
                          <button
                            type="button"
                            onClick={() => onToggleReminderDone(rem.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                                rem.is_done
                                  ? "border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white"
                                  : "border-[var(--theme-border)] bg-white"
                              }`}
                            >
                              {rem.is_done && <Check className="h-2.5 w-2.5" />}
                            </span>
                            <span
                              className={`font-semibold leading-snug ${
                                rem.is_done
                                  ? "line-through text-[var(--theme-muted)]"
                                  : "text-[var(--theme-ink)]"
                              }`}
                            >
                              {rem.title}
                            </span>
                          </button>
                        ) : (
                          <span
                            className={`font-semibold leading-snug ${
                              rem.is_done
                                ? "line-through text-[var(--theme-muted)]"
                                : "text-[var(--theme-ink)]"
                            }`}
                          >
                            {rem.title}
                          </span>
                        )}
                        <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--theme-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--theme-soft-text)] tabular-nums">
                          {rem.is_done
                            ? "Selesai"
                            : rem.reminder_time || "Agenda"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {selectedDayTx.length > 0 && (
                  <div className="space-y-1.5 pt-0.5">
                    <p className="text-[11px] font-bold text-[var(--theme-muted)]">
                      Transaksi tanggal ini
                    </p>
                    {selectedDayTx.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-2 text-xs"
                      >
                        <span className="font-semibold leading-snug text-[var(--theme-ink)]">
                          {tx.title}
                        </span>
                        <span
                          className={`shrink-0 whitespace-nowrap font-bold tabular-nums ${
                            tx.type === "income"
                              ? "text-[var(--theme-primary)]"
                              : "text-[var(--theme-ink)]"
                          }`}
                        >
                          {tx.type === "income" ? "+" : "-"}
                          {formatRupiah(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {!selectedPagi &&
                  !selectedMalam &&
                  selectedBillsDue.length === 0 &&
                  selectedDayReminders.length === 0 &&
                  selectedDayTx.length === 0 && (
                    <p className="rounded-xl border border-dashed border-[var(--theme-border)] bg-[var(--theme-surface-muted)]/60 px-3 py-4 text-center text-xs text-[var(--theme-muted)]">
                      Belum ada catatan khusus pada tanggal ini.
                    </p>
                  )}
              </div>
            </div>
        </div>
        </div>
      </section>

      {/* 3. Tagihan Rutin & Ringkasan Pengeluaran (Kartu Elegan di HP, Tabel Rapi di Desktop) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="card-elevated rounded-[24px] p-5 lg:col-span-6">
          <div className="mb-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-display text-lg leading-snug text-[var(--theme-ink)]">
                Tagihan Rutin Bulan Ini
              </h3>
              <p className="text-[11px] text-[var(--theme-muted)]">
                {paidBillsCount} dari {fixedBills.length} tagihan sudah lunas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("budget")}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/85 px-3 py-1.5 text-xs font-bold text-[var(--theme-soft-text)] transition hover:bg-[var(--theme-soft)]"
            >
              <span>Lihat semua</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {fixedBills.map(({ category, billPayment }) => {
              const isPaid = Boolean(billPayment?.is_paid);
              const tone = getCategorySoftTone(category.icon);
              return (
                <div
                  key={category.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-3 transition hover:bg-white"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: tone.bg, color: tone.fg }}
                    >
                      <CategoryIcon icon={category.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--theme-ink)]">
                        {category.name}
                      </p>
                      <p className="text-[11px] text-[var(--theme-muted)]">
                        {formatCompactRupiah(category.monthly_limit)}
                        {category.due_day ? ` • Tgl ${category.due_day}` : ""}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onToggleBillPaid(category, Number(category.monthly_limit))
                    }
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                      isPaid
                        ? "bg-[var(--theme-soft)] text-[var(--theme-soft-text)]"
                        : "bg-[var(--theme-primary)] text-white shadow-2xs hover:bg-[var(--theme-primary-hover)]"
                    }`}
                  >
                    {isPaid ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Lunas
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5" /> Bayar
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card-elevated rounded-[24px] p-5 lg:col-span-6">
          <div className="mb-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-display text-lg leading-snug text-[var(--theme-ink)]">
                Ringkasan Pengeluaran Terbaru
              </h3>
              <p className="text-[11px] text-[var(--theme-muted)]">
                Aktivitas keuangan terakhir keluarga
              </p>
            </div>
            <button
              type="button"
              onClick={() => onQuickAdd({ type: "expense" })}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/85 px-3 py-1.5 text-xs font-bold text-[var(--theme-soft-text)] transition hover:bg-[var(--theme-soft)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Catat</span>
            </button>
          </div>

          <div className="space-y-2">
            {recentTx.map((tx) => {
              const cat = snapshot.categories.find(
                (c) => c.id === tx.category_id
              );
              const tone = cat
                ? getCategorySoftTone(cat.icon)
                : { bg: "var(--theme-soft)", fg: "var(--theme-primary)" };
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5"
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
                  <span
                    className={`shrink-0 text-xs font-extrabold tabular-nums ${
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
            })}
            {recentTx.length === 0 && (
              <p className="py-6 text-center text-xs text-[var(--theme-muted)]">
                Belum ada transaksi di bulan ini.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* 3b. Pengingat & Agenda Mendatang Suami-Istri */}
      <section className="card-elevated rounded-[24px] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3EBF8] text-[#753E96]">
              <BellRing className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-lg text-[var(--theme-ink)]">
                Agenda &amp; Pengingat Mendatang
              </h3>
              <p className="font-handwriting text-xs text-[var(--theme-muted)]">
                Pengingat bersama suami &amp; istri
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("reminders")}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[var(--theme-primary)] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[var(--theme-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Kelola Agenda</span>
          </button>
        </div>

        {upcomingReminders.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--theme-border)] py-4 text-center text-xs text-[var(--theme-muted)]">
            Belum ada agenda mendatang. Klik Tambah / Kelola untuk membuat pengingat.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {upcomingReminders.map((rem) => (
              <div
                key={rem.id}
                className="flex items-center justify-between gap-2.5 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleReminderDone?.(rem.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--theme-border)] bg-white text-[var(--theme-primary)] hover:border-[var(--theme-primary)]">
                    {rem.is_done && <Check className="h-3 w-3" />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--theme-ink)]">
                      {rem.title}
                    </p>
                    <p className="truncate text-[10px] text-[var(--theme-muted)]">
                      {formatDateShort(rem.reminder_date)}
                      {rem.reminder_time ? ` • ${rem.reminder_time}` : ""} •{" "}
                      {rem.created_by_name}
                    </p>
                  </div>
                </button>
                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#753E96] border border-[#E7DCF2]">
                  {rem.category}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Kartu Ringkasan Pos (Di bagian bawah) */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate("budget")}
          className="card-elevated rounded-2xl border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/70 p-4 text-left transition hover:-translate-y-0.5"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--theme-primary)] text-white">
            <Wallet className="h-4 w-4" />
          </span>
          <p className="mt-3 text-xs font-semibold text-[var(--theme-muted)]">
            Tagihan wajib
          </p>
          <p className="mt-0.5 text-xl font-extrabold tabular-nums text-[var(--theme-ink)]">
            {paidBillsCount} / {fixedBills.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--theme-muted)]">
            Sisa: {formatCompactRupiah(summary.unpaidBillsAmount)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("budget")}
          className="card-elevated rounded-2xl border-[#EFE0D8] bg-[#FAF2EE] p-4 text-left transition hover:-translate-y-0.5"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#C97B5D] text-white">
            <ShoppingBasket className="h-4 w-4" />
          </span>
          <p className="mt-3 text-xs font-semibold text-[var(--theme-muted)]">
            Belanja dapur
          </p>
          <p className="mt-0.5 text-xl font-extrabold tabular-nums text-[var(--theme-ink)]">
            {formatCompactRupiah(kitchenSpent)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--theme-muted)]">
            Sayur masak &amp; makan luar
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("budget")}
          className="card-elevated rounded-2xl border-[#E4E0F2] bg-[#F3F1FA] p-4 text-left transition hover:-translate-y-0.5"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#7C6BB8] text-white">
            <Fuel className="h-4 w-4" />
          </span>
          <p className="mt-3 text-xs font-semibold text-[var(--theme-muted)]">
            Bensin &amp; motor
          </p>
          <p className="mt-0.5 text-xl font-extrabold tabular-nums text-[var(--theme-ink)]">
            {formatCompactRupiah(motorSpent)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--theme-muted)]">
            Bensin + dana servis oli
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("meals")}
          className="card-elevated rounded-2xl border-[#EFE3CE] bg-[#FBF5EA] p-4 text-left transition hover:-translate-y-0.5"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#C28D38] text-white">
            <ChefHat className="h-4 w-4" />
          </span>
          <p className="mt-3 text-xs font-semibold text-[var(--theme-muted)]">
            Menu 30 hari
          </p>
          <p className="mt-0.5 text-xl font-extrabold tabular-nums text-[var(--theme-ink)]">
            {cookedCount} / {monthMeals.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--theme-muted)]">
            2x masak • Belanja pagi
          </p>
        </button>
      </section>
    </div>
  );
}
