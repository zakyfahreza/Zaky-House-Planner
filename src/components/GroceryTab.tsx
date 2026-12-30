"use client";

import Image from "next/image";
import { useState } from "react";
import {
  CalendarDays,
  Carrot,
  Check,
  Copy,
  Egg,
  Flame,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { formatCompactRupiah, formatRupiah, getCurrentPlanDay } from "@/lib/format";
import {
  aggregateGroceriesForCycle,
  formatGroceryWhatsAppText,
  getCycleDayRange,
  getCycleKey,
  getCycleLabel,
} from "@/lib/grocery";
import type {
  GroceryCategory,
  GroceryCycle,
  MealPlanItem,
} from "@/types/planner";

interface GroceryTabProps {
  meals: MealPlanItem[];
  groceryChecks: Record<string, boolean>;
  onToggleCheck: (cycleKey: string, itemKey: string) => Promise<void>;
  onLogGroceryExpense: (estimatedTotal: number, label: string) => void;
}

const GROUP_META: Array<{
  key: GroceryCategory;
  title: string;
  subtitle: string;
  cardCls: string;
  iconBg: string;
  iconFg: string;
  icon: React.ReactNode;
}> = [
  {
    key: "lauk",
    title: "Lauk Protein",
    subtitle: "Telur, tahu, tempe & ikan segar",
    cardCls: "border-[#EFE0C1] bg-[#FDF9F1]",
    iconBg: "#FBF0D9",
    iconFg: "#A36B14",
    icon: <Egg className="h-4 w-4" />,
  },
  {
    key: "sayur",
    title: "Sayuran Segar",
    subtitle: "Bahan tumis & sayur berkuah",
    cardCls: "border-[#CFE2D4] bg-[#F3FAF5]",
    iconBg: "#E2F2E7",
    iconFg: "#246A46",
    icon: <Carrot className="h-4 w-4" />,
  },
  {
    key: "bumbu",
    title: "Bumbu & Pelengkap",
    subtitle: "Bawang, cabai, kecap & rempah dasar",
    cardCls: "border-[#DCE6EF] bg-[#F4F8FB]",
    iconBg: "#E3EDF5",
    iconFg: "#2F4156",
    icon: <Flame className="h-4 w-4" />,
  },
];

export function GroceryTab({
  meals,
  groceryChecks,
  onToggleCheck,
  onLogGroceryExpense,
}: GroceryTabProps) {
  const todayDay = getCurrentPlanDay();
  const [cycle, setCycle] = useState<GroceryCycle>({
    type: "today",
    day: todayDay,
  });
  const [showMiniCal, setShowMiniCal] = useState(false);
  const [copied, setCopied] = useState(false);

  const cycleKey = getCycleKey(cycle);
  const cycleLabel = getCycleLabel(cycle);
  const [rangeStart, rangeEnd] = getCycleDayRange(cycle);
  const items = aggregateGroceriesForCycle(meals, cycle, groceryChecks);

  const checkedCount = items.filter((i) => i.is_checked).length;
  const progressPct =
    items.length > 0 ? Math.round((checkedCount / items.length) * 100) : 0;
  const totalEst = items.reduce((acc, i) => acc + i.est_price, 0);

  async function handleCopyWhatsApp() {
    const text = formatGroceryWhatsAppText(items, cycleLabel);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div className="space-y-4">
      {/* Header Belanja Tukang Sayur yang Hidup & Informatif */}
      <section className="card-elevated relative overflow-hidden rounded-[24px] p-4 sm:p-5">
        <Image
          src="/assets/botanical-branch.png"
          alt=""
          width={683}
          height={1086}
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-6 h-44 w-auto select-none opacity-20"
        />
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-[var(--theme-ink)] sm:text-2xl">
              Belanja{" "}
              <span className="italic text-[var(--theme-primary)]">
                Tukang Sayur
              </span>
            </h2>
            <p className="text-xs text-[var(--theme-muted)]">
              Bahan Pagi &amp; Malam otomatis tergabung sesuai siklus pilihan
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)] px-3.5 py-2 text-right">
            <p className="text-[10px] font-bold text-[var(--theme-soft-text)]">
              Estimasi belanja
            </p>
            <p className="text-base font-extrabold tabular-nums text-[var(--theme-primary)]">
              {formatRupiah(totalEst)}
            </p>
          </div>
        </div>

        {/* Pilihan Siklus Cepat & Rekap Belanja 5 Hari */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCycle({ type: "today", day: todayDay })}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              cycle.type === "today" && cycle.day === todayDay
                ? "bg-[var(--theme-primary)] text-white shadow-2xs"
                : "bg-[var(--theme-surface-muted)] text-[var(--theme-muted)] border border-[var(--theme-border)]"
            }`}
          >
            Pagi ini
          </button>
          <button
            type="button"
            onClick={() =>
              setCycle({ type: "3day", startDay: Math.min(28, todayDay) })
            }
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              cycle.type === "3day"
                ? "bg-[var(--theme-primary)] text-white shadow-2xs"
                : "bg-[var(--theme-surface-muted)] text-[var(--theme-muted)] border border-[var(--theme-border)]"
            }`}
          >
            3 hari ({Math.min(28, todayDay)}–{Math.min(28, todayDay) + 2})
          </button>
          <button
            type="button"
            onClick={() =>
              setCycle({ type: "5day", startDay: Math.min(26, todayDay) })
            }
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              cycle.type === "5day" &&
              cycle.startDay === Math.min(26, todayDay)
                ? "bg-[var(--theme-primary)] text-white shadow-2xs"
                : "bg-[var(--theme-soft)]/80 text-[var(--theme-soft-text)] border border-[var(--theme-soft-strong)]"
            }`}
          >
            Rekap 5 hari ({Math.min(26, todayDay)}–{Math.min(26, todayDay) + 4})
          </button>
          {([1, 6, 11, 16, 21, 26] as const).map((start) => (
            <button
              key={start}
              type="button"
              onClick={() => setCycle({ type: "5day", startDay: start })}
              className={`rounded-full px-2.5 py-1.5 text-xs font-bold transition ${
                cycle.type === "5day" && cycle.startDay === start
                  ? "bg-[var(--theme-primary)] text-white shadow-2xs"
                  : "bg-[var(--theme-surface-muted)] text-[var(--theme-muted)] border border-[var(--theme-border)]"
              }`}
            >
              {start}–{start + 4}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowMiniCal((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              showMiniCal
                ? "bg-[var(--theme-soft)] text-[var(--theme-soft-text)] border border-[var(--theme-primary)]"
                : "bg-white text-[var(--theme-ink)] border border-[var(--theme-border)]"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Pilih tgl
          </button>
        </div>

        {/* Collapsible Mini Calendar */}
        {showMiniCal && (
          <div className="mt-3 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3">
            <p className="mb-2 text-[11px] font-bold text-[var(--theme-muted)]">
              Klik tanggal untuk belanja 1 hari (Aktif: {cycleLabel})
            </p>
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => {
                const inRange = d >= rangeStart && d <= rangeEnd;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCycle({ type: "today", day: d })}
                    className={`rounded-lg py-1.5 text-center text-[11px] font-bold tabular-nums transition ${
                      inRange
                        ? "bg-[var(--theme-primary)] text-white"
                        : "bg-white text-[var(--theme-ink)] hover:bg-[var(--theme-soft)]"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Visual Progress & Ringkasan Kategori */}
        <div className="mt-4 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--theme-ink)]">
              <ShoppingBag className="h-4 w-4 text-[var(--theme-primary)]" />
              {cycleLabel} • {checkedCount}/{items.length} masuk keranjang
            </span>
            <span className="font-extrabold tabular-nums text-[var(--theme-primary)]">
              {progressPct}%
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white">
            <div
              className="h-full rounded-full bg-[var(--theme-primary)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {GROUP_META.map((g) => {
                const count = items.filter((i) => i.category === g.key).length;
                return (
                  <span
                    key={g.key}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold"
                    style={{ backgroundColor: g.iconBg, color: g.iconFg }}
                  >
                    {g.icon}
                    {g.title.split(" ")[0]} ({count})
                  </span>
                );
              })}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-border)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--theme-ink)] hover:bg-[var(--theme-soft)]"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Tersalin!" : "Salin WA"}
              </button>
              <button
                type="button"
                onClick={() => onLogGroceryExpense(totalEst, cycleLabel)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-primary)] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[var(--theme-primary-hover)]"
              >
                <Wallet className="h-3.5 w-3.5" />
                Catat Belanja
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Kartu Checklist Berwarna Per Kategori */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {GROUP_META.map((group) => {
          const groupItems = items.filter((i) => i.category === group.key);
          if (groupItems.length === 0) return null;
          const groupChecked = groupItems.filter((i) => i.is_checked).length;

          return (
            <section
              key={group.key}
              className={`card-elevated rounded-[24px] border p-4 ${group.cardCls}`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: group.iconBg,
                      color: group.iconFg,
                    }}
                  >
                    {group.icon}
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--theme-ink)]">
                      {group.title}
                    </h3>
                    <p className="text-[11px] text-[var(--theme-muted)]">
                      {group.subtitle}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-[var(--theme-ink)] border border-[var(--theme-border)]">
                  {groupChecked}/{groupItems.length}
                </span>
              </div>

              <div className="space-y-2">
                {groupItems.map((item) => (
                  <button
                    key={item.item_key}
                    type="button"
                    onClick={() => onToggleCheck(cycleKey, item.item_key)}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border bg-white px-3 py-2.5 text-left transition ${
                      item.is_checked
                        ? "border-transparent opacity-60"
                        : "border-[var(--theme-border)] shadow-2xs hover:border-[var(--theme-primary)]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                          item.is_checked
                            ? "border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white"
                            : "border-[var(--theme-border)] bg-[var(--theme-surface-muted)]"
                        }`}
                      >
                        {item.is_checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs font-bold ${
                            item.is_checked
                              ? "line-through text-[var(--theme-muted)]"
                              : "text-[var(--theme-ink)]"
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="truncate text-[10px] text-[var(--theme-muted)]">
                          {item.used_in_dishes[0]}
                          {item.used_in_dishes.length > 1
                            ? ` +${item.used_in_dishes.length - 1} menu`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className="inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                        style={{
                          backgroundColor: group.iconBg,
                          color: group.iconFg,
                        }}
                      >
                        {item.total_qty} {item.unit}
                      </span>
                      <p className="mt-0.5 text-[10px] font-semibold tabular-nums text-[var(--theme-muted)]">
                        ~{formatCompactRupiah(item.est_price)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
