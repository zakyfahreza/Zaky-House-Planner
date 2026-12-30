"use client";

import Image from "next/image";
import { useState } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Download,
  Flame,
  ImageDown,
  LayoutList,
  Moon,
  Plus,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  TableProperties,
  X,
} from "lucide-react";
import { ModalPortal } from "@/components/ModalPortal";
import { MonthCalendar } from "@/components/MonthCalendar";
import {
  formatCompactRupiah,
  formatMonthLabel,
  formatRupiah,
  formatSharedBaseNote,
  getCurrentPlanDay,
} from "@/lib/format";
import {
  getAllRecipesCatalog,
  getGorenganRecipesCatalog,
  recommendGorenganForMeal,
  type RecipeTemplate,
} from "@/lib/recipes";
import { generateWeeklyMealPosterDataUrl } from "@/lib/weekly-poster";
import type { MealPlanItem, ProteinType, VeggieStyle } from "@/types/planner";

interface MealPlannerTabProps {
  monthKey: string;
  householdId: string;
  meals: MealPlanItem[];
  onRegenerate30Days: (opts: {
    seedOffset: number;
    preferenceNote: string;
    useGemini: boolean;
    includeGorengan: boolean;
  }) => Promise<string | null>;
  onSwapRecipe: (mealId: string, recipe: RecipeTemplate) => Promise<void>;
  onAddGorengan: (mealId: string, gorengan: RecipeTemplate) => Promise<void>;
  onToggleCooked: (mealId: string) => Promise<void>;
  onOpenRecipe: (meal: MealPlanItem) => void;
}

const PROTEIN_BADGE: Record<
  ProteinType,
  { label: string; cls: string; dot: string }
> = {
  telur: {
    label: "Telur",
    cls: "bg-[#FBF3E4] text-[#9A6B21] border-[#EFE0C1]",
    dot: "bg-[#D99B26]",
  },
  tahu: {
    label: "Tahu",
    cls: "bg-[#F2F2EE] text-[#585A52] border-[#E0E1D8]",
    dot: "bg-[#8D9186]",
  },
  tempe: {
    label: "Tempe",
    cls: "bg-[#FAF0EA] text-[#A25B39] border-[#EDD8CC]",
    dot: "bg-[#C97B5D]",
  },
  ikan: {
    label: "Ikan",
    cls: "bg-[#EDF4F8] text-[#2F6482] border-[#D3E3ED]",
    dot: "bg-[#4A8DB7]",
  },
  kombinasi: {
    label: "Kombinasi",
    cls: "bg-[var(--theme-soft)] text-[var(--theme-soft-text)] border-[var(--theme-soft-strong)]",
    dot: "bg-[var(--theme-primary)]",
  },
};

export function MealPlannerTab({
  monthKey,
  meals,
  onRegenerate30Days,
  onSwapRecipe,
  onAddGorengan,
  onToggleCooked,
  onOpenRecipe,
}: MealPlannerTabProps) {
  const todayDay = getCurrentPlanDay();
  const [selectedDay, setSelectedDay] = useState<number>(todayDay);
  const [viewMode, setViewMode] = useState<"calendar" | "daily" | "table">(
    "calendar"
  );
  const [showGenPanel, setShowGenPanel] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genNotice, setGenNotice] = useState<string | null>(null);
  const [preferenceNote, setPreferenceNote] = useState("");
  const [includeGorengan, setIncludeGorengan] = useState(true);
  const [swapTarget, setSwapTarget] = useState<MealPlanItem | null>(null);
  const [gorenganTarget, setGorenganTarget] = useState<MealPlanItem | null>(
    null
  );
  const [swapProteinFilter, setSwapProteinFilter] = useState<
    "all" | ProteinType
  >("all");
  const [swapVeggieFilter, setSwapVeggieFilter] = useState<
    "all" | VeggieStyle
  >("all");

  // Poster Menu 5 Hari Generator Modal state
  const [posterOpen, setPosterOpen] = useState(false);
  const [posterStartDay, setPosterStartDay] = useState<number>(() =>
    Math.min(26, todayDay)
  );
  const [posterIncludeSteps, setPosterIncludeSteps] = useState(true);
  const [posterIncludePrices, setPosterIncludePrices] = useState(true);
  const [posterDataUrl, setPosterDataUrl] = useState<string | null>(null);
  const [posterGenerating, setPosterGenerating] = useState(false);
  const [posterShareNotice, setPosterShareNotice] = useState<string | null>(
    null
  );

  async function buildFiveDayPoster(
    startDay: number,
    withSteps: boolean,
    withPrices: boolean
  ) {
    setPosterGenerating(true);
    setPosterShareNotice(null);
    try {
      const url = await generateWeeklyMealPosterDataUrl({
        monthKey,
        startDay,
        meals,
        includeRecipeSteps: withSteps,
        includePrices: withPrices,
      });
      setPosterDataUrl(url);
    } finally {
      setPosterGenerating(false);
    }
  }

  const dayMeals = meals.filter((m) => m.day_number === selectedDay);
  const pagiMeal = dayMeals.find((m) => m.slot === "pagi");
  const malamMeal = dayMeals.find((m) => m.slot === "malam");

  const totalMonthEst = meals.reduce(
    (acc, m) => acc + Number(m.estimated_cost),
    0
  );
  const avgDailyCost = Math.round(totalMonthEst / 30);

  const catalog = getAllRecipesCatalog().filter((r) => {
    if (swapProteinFilter !== "all" && r.protein_type !== swapProteinFilter) {
      return false;
    }
    if (swapVeggieFilter !== "all" && r.veggie_style !== swapVeggieFilter) {
      return false;
    }
    return true;
  });

  async function handleGenerate(useGemini: boolean) {
    setGenerating(true);
    setGenNotice(null);
    try {
      const seedOffset = Math.floor(Math.random() * 11) + 1;
      const msg = await onRegenerate30Days({
        seedOffset,
        preferenceNote,
        useGemini,
        includeGorengan,
      });
      setGenNotice(msg);
      setShowGenPanel(false);
    } finally {
      setGenerating(false);
    }
  }

  function renderSelectedDayCards() {
    return (
      <div className="flex h-full flex-col justify-between space-y-3">
        {pagiMeal?.shared_base_note && (
          <div className="card-elevated relative overflow-hidden rounded-[22px] border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/50 p-4">
            <Image
              src="/assets/watercolor-wash.jpg"
              alt=""
              width={900}
              height={400}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-20 mix-blend-multiply"
            />
            <div className="relative z-10">
              <p className="font-handwriting text-sm text-[var(--theme-primary)]">
                Strategi belanja pagi — Hari ke-{selectedDay}
              </p>
              <p className="mt-0.5 text-xs font-medium leading-relaxed text-[var(--theme-ink)]">
                {formatSharedBaseNote(pagiMeal.shared_base_note)}
              </p>
            </div>
          </div>
        )}

        <div className="grid flex-1 grid-cols-1 gap-3">
          {[
            {
              slotLabel: "Masak pagi / siang",
              icon: <Sun className="h-4 w-4 text-amber-600" />,
              meal: pagiMeal,
              gradientCls:
                "bg-gradient-to-br from-[#FBF6EA]/90 via-white to-[var(--theme-soft)]/35",
              accentImg: "/assets/botanical-line.png",
            },
            {
              slotLabel: "Masak malam / sore",
              icon: <Moon className="h-4 w-4 text-indigo-600" />,
              meal: malamMeal,
              gradientCls:
                "bg-gradient-to-br from-[var(--theme-soft)]/60 via-white to-[#F5F2FA]/70",
              accentImg: "/assets/botanical-olive.png",
            },
          ].map(({ slotLabel, icon, meal, gradientCls, accentImg }) => {
            if (!meal) return null;
            const badge = PROTEIN_BADGE[meal.protein_type];
            return (
              <div
                key={meal.id}
                className={`card-elevated relative overflow-hidden rounded-[22px] p-4 transition ${gradientCls} ${
                  meal.is_cooked ? "ring-2 ring-[var(--theme-primary)]/40" : ""
                }`}
              >
                <Image
                  src={accentImg}
                  alt=""
                  width={400}
                  height={600}
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-6 -right-3 h-36 w-auto select-none opacity-20"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-2xs border border-[var(--theme-border)]">
                        {icon}
                      </span>
                      <span className="text-[11px] font-bold text-[var(--theme-muted)]">
                        {slotLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="rounded-full border border-[var(--theme-border)] bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[var(--theme-primary)]">
                        {meal.veggie_style === "tumis" ? "Tumis" : "Kuah"}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-2.5 font-display text-base leading-snug text-[var(--theme-ink)] sm:text-lg">
                    {meal.dish_title}
                  </h3>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[var(--theme-soft)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--theme-soft-text)]">
                      ~{formatRupiah(meal.estimated_cost)}
                    </span>
                    {meal.ingredients.slice(0, 3).map((ing, idx) => (
                      <span
                        key={idx}
                        className="rounded-full border border-[var(--theme-border)] bg-white/90 px-2.5 py-0.5 text-[10px] font-medium text-[var(--theme-muted)]"
                      >
                        {ing.name}
                      </span>
                    ))}
                    {meal.ingredients.length > 3 && (
                      <span className="text-[10px] font-semibold text-[var(--theme-muted)]">
                        +{meal.ingredients.length - 3} bahan
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(meal)}
                      className="order-1 flex items-center justify-center gap-1.5 rounded-full bg-[var(--theme-primary)] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[var(--theme-primary-hover)] sm:min-w-[90px] sm:flex-1"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Resep
                    </button>
                    <button
                      type="button"
                      onClick={() => setGorenganTarget(meal)}
                      className="order-3 flex items-center justify-center gap-1 rounded-full border border-[#EFE0C1] bg-[#FBF3E4] px-3 py-2 text-xs font-bold text-[#9A6B21] transition hover:bg-[#F7E8CA] sm:order-2"
                      title="Tambahkan lauk gorengan rekomendasi AI"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Gorengan
                    </button>
                    <button
                      type="button"
                      onClick={() => setSwapTarget(meal)}
                      className="order-4 flex items-center justify-center gap-1 rounded-full border border-[var(--theme-border)] bg-white/90 px-3 py-2 text-xs font-bold text-[var(--theme-ink)] hover:bg-white sm:order-3"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      Tukar
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleCooked(meal.id)}
                      className={`order-2 flex items-center justify-center gap-1 rounded-full px-3 py-2 text-xs font-bold transition sm:order-4 ${
                        meal.is_cooked
                          ? "bg-[var(--theme-primary)] text-white"
                          : "border border-[var(--theme-border)] bg-white/90 text-[var(--theme-primary)] hover:bg-white"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {meal.is_cooked ? "Sudah" : "Masak"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Compact Header Card */}
      <section className="card-elevated relative overflow-hidden rounded-[24px] p-4 sm:p-5">
        <Image
          src="/assets/botanical-olive.png"
          alt=""
          width={513}
          height={947}
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-8 h-40 w-auto select-none opacity-20"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="font-display text-xl text-[var(--theme-ink)] sm:text-2xl">
              Menu Masak{" "}
              <span className="italic text-[var(--theme-primary)]">
                30 Hari
              </span>
            </h2>
            <p className="text-[11px] text-[var(--theme-muted)]">
              2x sehari • Telur, tahu, tempe, ikan • Tumis &amp; kuah
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)] px-3 py-1.5 text-[11px] font-bold tabular-nums text-[var(--theme-soft-text)]">
              ~{formatCompactRupiah(avgDailyCost)}/hari
            </span>
            <button
              type="button"
              onClick={() => {
                const start = Math.min(26, selectedDay);
                setPosterStartDay(start);
                setPosterOpen(true);
                void buildFiveDayPoster(
                  start,
                  posterIncludeSteps,
                  posterIncludePrices
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-primary)] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--theme-primary-hover)]"
            >
              <ImageDown className="h-3.5 w-3.5" />
              Poster 5 Hari
            </button>
            <button
              type="button"
              onClick={() => setShowGenPanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                showGenPanel
                  ? "bg-[var(--theme-primary)] text-white"
                  : "border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-ink)]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Acak Menu
            </button>
          </div>
        </div>

        {/* Collapsible Generator Bar */}
        {showGenPanel && (
          <div className="mt-3.5 space-y-2.5 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={preferenceNote}
                onChange={(e) => setPreferenceNote(e.target.value)}
                placeholder="Catatan opsional: misal kurangi pedas / perbanyak kuah..."
                className="flex-1 rounded-full border border-[var(--theme-border)] bg-white px-4 py-2 text-xs outline-none focus:border-[var(--theme-primary)]"
              />
              <button
                type="button"
                disabled={generating}
                onClick={() => handleGenerate(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--theme-primary)] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {generating ? "Menyusun..." : "Generate 30 Hari"}
              </button>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--theme-ink)]">
              <input
                type="checkbox"
                checked={includeGorengan}
                onChange={(e) => setIncludeGorengan(e.target.checked)}
                className="h-3.5 w-3.5 accent-[var(--theme-primary)]"
              />
              <span>
                Sertakan rekomendasi lauk gorengan AI (bakwan, mendoan, tahu isi)
              </span>
            </label>
          </div>
        )}

        {genNotice && (
          <p className="mt-2.5 rounded-xl bg-[var(--theme-soft)] px-3.5 py-2 text-xs font-medium text-[var(--theme-soft-text)]">
            {genNotice}
          </p>
        )}

        {/* Single-line 3-Tab Switch */}
        <div className="mt-3.5 grid grid-cols-3 gap-1 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-1">
          {[
            {
              id: "calendar" as const,
              label: "Kalender",
              icon: <CalendarDays className="h-3.5 w-3.5" />,
            },
            {
              id: "daily" as const,
              label: "Harian",
              icon: <LayoutList className="h-3.5 w-3.5" />,
            },
            {
              id: "table" as const,
              label: "Tabel",
              icon: <TableProperties className="h-3.5 w-3.5" />,
            },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                viewMode === mode.id
                  ? "bg-white text-[var(--theme-primary)] shadow-2xs"
                  : "text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
              }`}
            >
              {mode.icon}
              <span>{mode.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* View 1: Kalender Watercolor + Detail Panel Rata Atas & Rata Bawah */}
      {viewMode === "calendar" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
          <section className="card-elevated relative flex h-full flex-col justify-between overflow-hidden rounded-[24px] p-4 sm:p-5 lg:col-span-7">
            <Image
              src="/assets/watercolor-wash.jpg"
              alt=""
              width={900}
              height={600}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-30 mix-blend-multiply"
            />
            <Image
              src="/assets/botanical-line.png"
              alt=""
              width={333}
              height={683}
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -left-6 hidden h-44 w-auto select-none opacity-20 sm:block"
            />

            <div className="relative z-10">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg text-[var(--theme-ink)]">
                    Kalender{" "}
                    <span className="inline-block whitespace-nowrap italic text-[var(--theme-primary)]">
                      {formatMonthLabel(monthKey)}
                    </span>
                  </h3>
                  <p className="font-handwriting text-xs text-[var(--theme-muted)]">
                    Pilih tanggal untuk lihat menu pagi &amp; malam
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 rounded-full border border-white/80 bg-white/80 px-3 py-1 text-[11px] text-[var(--theme-muted)] backdrop-blur-xs">
                  {(["telur", "tahu", "tempe", "ikan"] as ProteinType[]).map(
                    (p) => (
                      <span key={p} className="inline-flex items-center gap-1">
                        <span
                          className={`h-2 w-2 rounded-full ${PROTEIN_BADGE[p].dot}`}
                        />
                        <span className="capitalize font-semibold">{p}</span>
                      </span>
                    )
                  )}
                </div>
              </div>

              <MonthCalendar
                monthKey={monthKey}
                selectedDay={selectedDay}
                todayDay={todayDay}
                onSelectDay={(d) => setSelectedDay(Math.min(30, d))}
                compact
                renderCellContent={(cell) => {
                  if (cell.day > 30) {
                    return (
                      <span className="block text-center text-[9px] text-[var(--theme-muted)]">
                        Bebas
                      </span>
                    );
                  }
                  const p = meals.find(
                    (m) => m.day_number === cell.day && m.slot === "pagi"
                  );
                  const m = meals.find(
                    (m) => m.day_number === cell.day && m.slot === "malam"
                  );
                  const allCooked = Boolean(p?.is_cooked && m?.is_cooked);

                  return (
                    <div className="flex flex-col items-center gap-0.5">
                      <div className="flex items-center justify-center gap-1">
                        {p && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              PROTEIN_BADGE[p.protein_type].dot
                            }`}
                          />
                        )}
                        {m && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              PROTEIN_BADGE[m.protein_type].dot
                            }`}
                          />
                        )}
                        {allCooked && (
                          <Check className="h-2.5 w-2.5 text-[var(--theme-primary)]" />
                        )}
                      </div>
                      {p && m && (
                        <span className="hidden truncate text-[9px] font-semibold text-[var(--theme-muted)] sm:block">
                          {PROTEIN_BADGE[p.protein_type].label.slice(0, 3)}/
                          {PROTEIN_BADGE[m.protein_type].label.slice(0, 3)}
                        </span>
                      )}
                    </div>
                  );
                }}
              />
            </div>

            {/* Footer Ringkas Frosted Glass */}
            <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/85 bg-white/85 px-3.5 py-2.5 text-xs shadow-2xs backdrop-blur-xs">
              <span className="font-handwriting text-sm text-[var(--theme-primary)]">
                Menu aktif: Hari ke-{selectedDay} • 2x masak
              </span>
              <span className="font-bold tabular-nums text-[var(--theme-ink)]">
                Est. bulan ini {formatCompactRupiah(totalMonthEst)}
              </span>
            </div>
          </section>

          <div className="flex h-full flex-col justify-between lg:col-span-5">
            {renderSelectedDayCards()}
          </div>
        </div>
      )}

      {/* View 2: Fokus Harian (Strip Horizontal 1–30) */}
      {viewMode === "daily" && (
        <section className="space-y-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => {
              const active = day === selectedDay;
              const items = meals.filter((m) => m.day_number === day);
              const allDone =
                items.length > 0 && items.every((m) => m.is_cooked);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`flex min-w-[56px] flex-col items-center rounded-2xl border px-2.5 py-2 transition ${
                    active
                      ? "border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white shadow-xs"
                      : "border-[var(--theme-border)] bg-white text-[var(--theme-ink)] hover:bg-[var(--theme-soft)]"
                  }`}
                >
                  <span className="text-[10px] font-semibold opacity-80">
                    Hari
                  </span>
                  <span className="text-base font-extrabold tabular-nums">
                    {day}
                  </span>
                  <span
                    className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                      allDone
                        ? active
                          ? "bg-emerald-200"
                          : "bg-[var(--theme-primary)]"
                        : "bg-transparent"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {renderSelectedDayCards()}
        </section>
      )}

      {/* View 3: Tabel Lengkap 30 Hari */}
      {viewMode === "table" && (
        <section className="card-elevated rounded-[24px] p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-display text-lg text-[var(--theme-ink)]">
              Tabel Rencana Masak 30 Hari
            </h3>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/80 px-3 py-1 text-[11px] font-bold text-[var(--theme-soft-text)]">
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--theme-primary)]" />
              Ketuk kartu menu untuk melihat resep &amp; bahan
            </span>
          </div>

          {/* Tampilan Mobile: Kartu harian responsif tanpa terpotong kanan */}
          <div className="space-y-2.5 md:hidden">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => {
              const p = meals.find(
                (m) => m.day_number === day && m.slot === "pagi"
              );
              const ml = meals.find(
                (m) => m.day_number === day && m.slot === "malam"
              );
              const dayEst =
                (p?.estimated_cost ?? 0) + (ml?.estimated_cost ?? 0);

              return (
                <div
                  key={day}
                  className="rounded-2xl border border-[var(--theme-border)] bg-white/95 p-3 shadow-2xs"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[var(--theme-primary)] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-white">
                        Hari {day}
                      </span>
                      <span className="text-[11px] font-bold tabular-nums text-[var(--theme-muted)]">
                        {formatCompactRupiah(dayEst)}/hari
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDay(day);
                        setViewMode("calendar");
                      }}
                      className="rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--theme-soft-text)]"
                    >
                      Kalender
                    </button>
                  </div>

                  {p?.shared_base_note && (
                    <p className="mb-2 rounded-xl bg-[var(--theme-soft)]/45 px-2.5 py-1.5 text-[10.5px] leading-snug text-[var(--theme-soft-text)]">
                      <span className="font-bold">Belanja pagi:</span>{" "}
                      {formatSharedBaseNote(p.shared_base_note)}
                    </p>
                  )}

                  <div className="space-y-1.5">
                    {p && (
                      <button
                        type="button"
                        onClick={() => onOpenRecipe(p)}
                        className="group flex w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--theme-border)] bg-[#FAF9F4] px-3 py-2 text-left transition hover:border-[var(--theme-primary)] hover:bg-[var(--theme-soft)]/50 active:scale-[0.99]"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700">
                            <Sun className="h-3 w-3" /> Masak pagi / siang
                          </span>
                          <p className="mt-0.5 text-xs font-bold leading-snug text-[var(--theme-ink)] group-hover:text-[var(--theme-primary)]">
                            {p.dish_title}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--theme-soft-text)]">
                          Resep
                          <ChevronRight className="h-3 w-3" />
                        </span>
                      </button>
                    )}

                    {ml && (
                      <button
                        type="button"
                        onClick={() => onOpenRecipe(ml)}
                        className="group flex w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--theme-border)] bg-[#FAF9F4] px-3 py-2 text-left transition hover:border-[var(--theme-primary)] hover:bg-[var(--theme-soft)]/50 active:scale-[0.99]"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--theme-primary)]">
                            <Moon className="h-3 w-3" /> Masak malam / sore
                          </span>
                          <p className="mt-0.5 text-xs font-bold leading-snug text-[var(--theme-ink)] group-hover:text-[var(--theme-primary)]">
                            {ml.dish_title}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--theme-soft-text)]">
                          Resep
                          <ChevronRight className="h-3 w-3" />
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tampilan Desktop / Tablet: Tabel rapi dengan kartu judul interaktif */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--theme-border)] text-[11px] font-bold text-[var(--theme-muted)]">
                  <th className="w-16 pb-3 whitespace-nowrap">Hari</th>
                  <th className="pb-3 pr-2">Masak pagi / siang</th>
                  <th className="pb-3 pr-2">Masak malam / sore</th>
                  <th className="pb-3 pr-2">Belanja pagi bersama</th>
                  <th className="pb-3 pr-2 text-right whitespace-nowrap">
                    Est./hari
                  </th>
                  <th className="pb-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border)]/60">
                {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => {
                  const p = meals.find(
                    (m) => m.day_number === day && m.slot === "pagi"
                  );
                  const ml = meals.find(
                    (m) => m.day_number === day && m.slot === "malam"
                  );
                  const dayEst =
                    (p?.estimated_cost ?? 0) + (ml?.estimated_cost ?? 0);

                  return (
                    <tr
                      key={day}
                      className="hover:bg-[var(--theme-surface-muted)]/60"
                    >
                      <td className="py-2.5 pr-2 whitespace-nowrap font-extrabold tabular-nums text-[var(--theme-primary)]">
                        Hari {day}
                      </td>
                      <td className="py-2.5 pr-2">
                        {p && (
                          <button
                            type="button"
                            onClick={() => onOpenRecipe(p)}
                            className="group inline-flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-2.5 py-2 text-left transition hover:border-[var(--theme-primary)] hover:bg-[var(--theme-soft)]/55"
                          >
                            <span className="font-bold text-[var(--theme-ink)] group-hover:text-[var(--theme-primary)]">
                              {p.dish_title}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[var(--theme-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--theme-soft-text)]">
                              Resep
                              <ChevronRight className="h-3 w-3" />
                            </span>
                          </button>
                        )}
                      </td>
                      <td className="py-2.5 pr-2">
                        {ml && (
                          <button
                            type="button"
                            onClick={() => onOpenRecipe(ml)}
                            className="group inline-flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-2.5 py-2 text-left transition hover:border-[var(--theme-primary)] hover:bg-[var(--theme-soft)]/55"
                          >
                            <span className="font-bold text-[var(--theme-ink)] group-hover:text-[var(--theme-primary)]">
                              {ml.dish_title}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[var(--theme-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--theme-soft-text)]">
                              Resep
                              <ChevronRight className="h-3 w-3" />
                            </span>
                          </button>
                        )}
                      </td>
                      <td className="max-w-[200px] py-2.5 pr-2 text-[11px] text-[var(--theme-muted)]">
                        {p?.shared_base_note
                          ? formatSharedBaseNote(p.shared_base_note)
                          : "-"}
                      </td>
                      <td className="py-2.5 pr-2 text-right font-bold tabular-nums text-[var(--theme-ink)] whitespace-nowrap">
                        {formatCompactRupiah(dayEst)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDay(day);
                            setViewMode("calendar");
                          }}
                          className="rounded-full bg-[var(--theme-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--theme-soft-text)] hover:opacity-90"
                        >
                          Detail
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

      {/* Modal Generate Gambar Menu 5 Hari + Resep + Rekap Belanja */}
      {posterOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
            onClick={() => setPosterOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-[28px] bg-white p-5 shadow-2xl sm:p-6"
            >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl text-[var(--theme-ink)]">
                  Poster Menu 5 Hari
                </h3>
                <p className="text-xs text-[var(--theme-muted)]">
                  Desain ringkas 5 hari ke depan lengkap dengan resep praktis &amp;
                  rekap belanja
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPosterOpen(false)}
                className="rounded-full p-1.5 text-[var(--theme-muted)] hover:bg-[var(--theme-surface-muted)]"
                aria-label="Tutup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Kontrol Pilihan Rentang 5 Hari & Opsi Konten */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const start = Math.min(26, todayDay);
                    setPosterStartDay(start);
                    void buildFiveDayPoster(
                      start,
                      posterIncludeSteps,
                      posterIncludePrices
                    );
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    posterStartDay === Math.min(26, todayDay)
                      ? "bg-[var(--theme-primary)] text-white"
                      : "bg-[var(--theme-soft)] text-[var(--theme-soft-text)] border border-[var(--theme-soft-strong)]"
                  }`}
                >
                  5 Hari Ke Depan
                </button>
                {([1, 6, 11, 16, 21, 26] as const).map((start) => (
                  <button
                    key={start}
                    type="button"
                    onClick={() => {
                      setPosterStartDay(start);
                      void buildFiveDayPoster(
                        start,
                        posterIncludeSteps,
                        posterIncludePrices
                      );
                    }}
                    className={`rounded-full px-2.5 py-1.5 text-xs font-bold transition ${
                      posterStartDay === start
                        ? "bg-[var(--theme-primary)] text-white"
                        : "bg-white text-[var(--theme-muted)] border border-[var(--theme-border)]"
                    }`}
                  >
                    {start}–{start + 4}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--theme-ink)]">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={posterIncludeSteps}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setPosterIncludeSteps(val);
                      void buildFiveDayPoster(
                        posterStartDay,
                        val,
                        posterIncludePrices
                      );
                    }}
                    className="h-3.5 w-3.5 accent-[var(--theme-primary)]"
                  />
                  Resep singkat
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={posterIncludePrices}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setPosterIncludePrices(val);
                      void buildFiveDayPoster(
                        posterStartDay,
                        posterIncludeSteps,
                        val
                      );
                    }}
                    className="h-3.5 w-3.5 accent-[var(--theme-primary)]"
                  />
                  Perkiraan harga
                </label>
              </div>
            </div>

            {/* Area Preview Poster PNG — tetap terpasang agar transisi smooth tanpa berkedip */}
            <div className="relative flex-1 overflow-y-auto rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3">
              {posterDataUrl ? (
                <Image
                  src={posterDataUrl}
                  alt={`Poster Menu 5 Hari (${posterStartDay}–${Math.min(30, posterStartDay + 4)})`}
                  width={1600}
                  height={1800}
                  unoptimized
                  className={`mx-auto h-auto w-full rounded-xl shadow-sm transition-opacity duration-200 ${
                    posterGenerating ? "opacity-75" : "opacity-100"
                  }`}
                />
              ) : (
                <div className="flex h-64 items-center justify-center text-xs font-bold text-[var(--theme-muted)]">
                  Menyiapkan poster hari {posterStartDay}–
                  {Math.min(30, posterStartDay + 4)}...
                </div>
              )}
            </div>

            {posterShareNotice && (
              <p className="mt-2 text-center text-xs font-semibold text-[var(--theme-primary)]">
                {posterShareNotice}
              </p>
            )}

            {/* Tombol Download & Share */}
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={posterDataUrl ?? "#"}
                download={`menu-5-hari-${monthKey}-hari-${posterStartDay}-${Math.min(30, posterStartDay + 4)}.png`}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--theme-primary)] py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--theme-primary-hover)] ${
                  !posterDataUrl ? "pointer-events-none opacity-50" : ""
                }`}
              >
                <Download className="h-4 w-4" />
                Download Gambar (PNG)
              </a>

              <button
                type="button"
                disabled={!posterDataUrl}
                onClick={async () => {
                  if (!posterDataUrl) return;
                  const endD = Math.min(30, posterStartDay + 4);
                  try {
                    const blob = await (await fetch(posterDataUrl)).blob();
                    const file = new File(
                      [blob],
                      `menu-5-hari-hari-${posterStartDay}-${endD}.png`,
                      { type: "image/png" }
                    );
                    if (
                      navigator.canShare &&
                      navigator.canShare({ files: [file] })
                    ) {
                      await navigator.share({
                        title: `Menu Masak 5 Hari (Hari ${posterStartDay}–${endD})`,
                        text: `Menu masak, resep, dan rekap belanja tukang sayur Hari ${posterStartDay}–${endD}.`,
                        files: [file],
                      });
                    } else {
                      setPosterShareNotice(
                        "Browser ini tidak mendukung Share langsung — silakan klik Download Gambar (PNG) lalu kirim ke WhatsApp."
                      );
                    }
                  } catch {
                    setPosterShareNotice(
                      "Berbagi dibatalkan atau gunakan tombol Download Gambar (PNG)."
                    );
                  }
                }}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[var(--theme-border)] bg-white px-4 py-3 text-xs font-bold text-[var(--theme-ink)] hover:bg-[var(--theme-soft)] disabled:opacity-50"
              >
                <Share2 className="h-4 w-4" />
                Bagikan
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Modal Tukar Menu (Centered) */}
      {swapTarget && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => setSwapTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-[28px] bg-white p-5 shadow-2xl"
            >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg text-[var(--theme-ink)]">
                  Tukar Menu Hari ke-{swapTarget.day_number} (
                  {swapTarget.slot === "pagi" ? "Pagi" : "Malam"})
                </h3>
                <p className="text-xs text-[var(--theme-muted)]">
                  Pilih menu pengganti sesuai stok tukang sayur hari ini
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwapTarget(null)}
                className="rounded-full p-1.5 text-[var(--theme-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {(["all", "telur", "tahu", "tempe", "ikan"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSwapProteinFilter(p)}
                  className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                    swapProteinFilter === p
                      ? "bg-[var(--theme-primary)] text-white"
                      : "bg-[var(--theme-surface-muted)] text-[var(--theme-muted)]"
                  }`}
                >
                  {p === "all" ? "Semua Lauk" : p}
                </button>
              ))}
              {(["all", "tumis", "kuah"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSwapVeggieFilter(v)}
                  className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                    swapVeggieFilter === v
                      ? "bg-[var(--theme-primary-hover)] text-white"
                      : "bg-[var(--theme-soft)] text-[var(--theme-soft-text)]"
                  }`}
                >
                  {v === "all" ? "Tumis & Kuah" : v}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {catalog.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={async () => {
                    await onSwapRecipe(swapTarget.id, r);
                    setSwapTarget(null);
                  }}
                  className="w-full rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3.5 text-left transition hover:border-[var(--theme-primary)] hover:bg-[var(--theme-soft)]/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--theme-ink)]">
                      {r.dish_title}
                    </span>
                    <span className="shrink-0 text-xs font-extrabold text-[var(--theme-primary)]">
                      {formatRupiah(r.estimated_cost)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--theme-muted)]">
                    Lauk: {r.protein_type} • Sayur: {r.veggie_style}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
      {/* Modal Tambah Lauk Gorengan Rekomendasi AI */}
      {gorenganTarget && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => setGorenganTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-[28px] bg-white p-5 shadow-2xl"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg text-[var(--theme-ink)]">
                    Lauk Gorengan Rekomendasi AI
                  </h3>
                  <p className="text-xs text-[var(--theme-muted)]">
                    Tambahkan pelengkap renyah untuk Hari ke-
                    {gorenganTarget.day_number} (
                    {gorenganTarget.slot === "pagi" ? "Pagi" : "Malam"})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGorenganTarget(null)}
                  className="rounded-full p-1.5 text-[var(--theme-muted)] hover:bg-[var(--theme-surface-muted)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {(() => {
                const bestPick = recommendGorenganForMeal(gorenganTarget);
                const allGorengan = getGorenganRecipesCatalog();
                return (
                  <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                    <button
                      type="button"
                      onClick={async () => {
                        await onAddGorengan(gorenganTarget.id, bestPick);
                        setGorenganTarget(null);
                      }}
                      className="w-full rounded-2xl border border-[var(--theme-primary)] bg-gradient-to-r from-[#FBF6EA] via-white to-[var(--theme-soft)]/70 p-4 text-left shadow-xs transition hover:shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--theme-primary)] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          <Flame className="h-3 w-3" />
                          Rekomendasi AI Paling Cocok
                        </span>
                        <span className="text-xs font-extrabold text-[var(--theme-primary)]">
                          +{formatRupiah(bestPick.estimated_cost)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-extrabold text-[var(--theme-ink)]">
                        {bestPick.dish_title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--theme-muted)]">
                        Bahan:{" "}
                        {bestPick.ingredients.map((i) => i.name).join(", ")}
                      </p>
                    </button>

                    <p className="pt-1 text-[11px] font-bold text-[var(--theme-muted)]">
                      Pilihan lauk gorengan lainnya
                    </p>

                    {allGorengan
                      .filter((g) => g.id !== bestPick.id)
                      .map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={async () => {
                            await onAddGorengan(gorenganTarget.id, g);
                            setGorenganTarget(null);
                          }}
                          className="w-full rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3.5 text-left transition hover:border-[var(--theme-primary)] hover:bg-[var(--theme-soft)]/50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--theme-ink)]">
                              {g.dish_title}
                            </span>
                            <span className="shrink-0 text-xs font-extrabold text-[var(--theme-primary)]">
                              +{formatRupiah(g.estimated_cost)}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--theme-muted)]">
                            {g.ingredients.map((i) => i.name).join(", ")}
                          </p>
                        </button>
                      ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
