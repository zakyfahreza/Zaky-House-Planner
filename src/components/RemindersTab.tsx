"use client";

import Image from "next/image";
import { useState } from "react";
import {
  BellRing,
  CalendarClock,
  Check,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { ModalPortal } from "@/components/ModalPortal";
import { MonthCalendar } from "@/components/MonthCalendar";
import {
  formatDateShort,
  formatMonthLabel,
  getCurrentPlanDay,
  getTodayDateString,
} from "@/lib/format";
import type { HouseholdReminder, ReminderCategory } from "@/types/planner";

interface RemindersTabProps {
  monthKey: string;
  reminders: HouseholdReminder[];
  onAddReminder: (input: {
    title: string;
    reminder_date: string;
    reminder_time?: string;
    category: ReminderCategory;
    notes?: string;
  }) => Promise<void>;
  onToggleDone: (reminderId: string) => Promise<void>;
  onDeleteReminder: (reminderId: string) => Promise<void>;
}

const REMINDER_CAT_META: Record<
  ReminderCategory,
  { label: string; bg: string; fg: string }
> = {
  keuangan: { label: "Keuangan", bg: "#E3EDF4", fg: "#2F4156" },
  rumah: { label: "Rumah Tangga", bg: "#E5F2EA", fg: "#266846" },
  belanja: { label: "Belanja", bg: "#FBF3E4", fg: "#A36B14" },
  keluarga: { label: "Keluarga", bg: "#F3EBF8", fg: "#753E96" },
};

export function RemindersTab({
  monthKey,
  reminders,
  onAddReminder,
  onToggleDone,
  onDeleteReminder,
}: RemindersTabProps) {
  const todayDay = getCurrentPlanDay();
  const [selectedDay, setSelectedDay] = useState<number>(todayDay);
  const [showAddModal, setShowAddModal] = useState(false);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(getTodayDateString());
  const [time, setTime] = useState("08:00");
  const [category, setCategory] = useState<ReminderCategory>("rumah");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedDateKey = `${monthKey}-${String(selectedDay).padStart(2, "0")}`;
  const dayReminders = reminders.filter(
    (r) => r.reminder_date === selectedDateKey
  );

  const upcomingReminders = [...reminders].sort((a, b) =>
    a.reminder_date.localeCompare(b.reminder_date)
  );
  const pendingCount = reminders.filter((r) => !r.is_done).length;

  function openNewForSelectedDay() {
    setDate(selectedDateKey);
    setTitle("");
    setNotes("");
    setShowAddModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onAddReminder({
        title: title.trim(),
        reminder_date: date,
        reminder_time: time,
        category,
        notes,
      });
      setShowAddModal(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header Card dengan Latar Watercolor & Aksen Botanical */}
      <section className="card-elevated relative overflow-hidden rounded-[24px] p-4 sm:p-5">
        <Image
          src="/assets/watercolor-wash.jpg"
          alt=""
          width={900}
          height={400}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-28 mix-blend-multiply"
        />
        <Image
          src="/assets/botanical-line.png"
          alt=""
          width={333}
          height={683}
          aria-hidden="true"
          className="pointer-events-none -left-4 -top-6 absolute hidden h-32 w-auto -rotate-12 select-none opacity-20 sm:block"
        />
        <Image
          src="/assets/botanical-olive.png"
          alt=""
          width={513}
          height={947}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 -right-4 h-36 w-auto select-none opacity-25"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-[var(--theme-ink)] sm:text-2xl">
              Agenda &amp;{" "}
              <span className="italic text-[var(--theme-primary)]">
                Pengingat Keluarga
              </span>
            </h2>
            <p className="font-handwriting text-sm text-[var(--theme-muted)]">
              Catat jadwal penting mendatang untuk suami &amp; istri{" "}
              <span className="inline-block whitespace-nowrap font-semibold text-[var(--theme-primary)]">
                ({pendingCount} agenda aktif)
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={openNewForSelectedDay}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--theme-primary)] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--theme-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Agenda
          </button>
        </div>
      </section>

      {/* Split Calendar Watercolor + Daftar Agenda Mendatang (Rata Atas & Bawah) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        <section className="card-elevated relative flex flex-col justify-between overflow-hidden rounded-[24px] p-4 sm:p-5 lg:col-span-7">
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
            className="pointer-events-none -bottom-10 -left-6 absolute hidden h-44 w-auto select-none opacity-20 sm:block"
          />
          <Image
            src="/assets/botanical-blossom.png"
            alt=""
            width={795}
            height={943}
            aria-hidden="true"
            className="pointer-events-none -right-8 -top-8 absolute h-36 w-auto select-none opacity-20 sm:h-44"
          />

          <div className="relative z-10">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg text-[var(--theme-ink)]">
                  Kalender Agenda{" "}
                  <span className="inline-block whitespace-nowrap italic text-[var(--theme-primary)]">
                    {formatMonthLabel(monthKey)}
                  </span>
                </h3>
                <p className="font-handwriting text-xs text-[var(--theme-muted)]">
                  Klik tanggal untuk lihat atau tambah agenda
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 rounded-full border border-white/80 bg-white/80 px-3 py-1 text-[10px] font-semibold text-[var(--theme-muted)] backdrop-blur-xs">
                {(Object.keys(REMINDER_CAT_META) as ReminderCategory[]).map(
                  (key) => (
                    <span key={key} className="inline-flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: REMINDER_CAT_META[key].fg }}
                      />
                      <span>
                        {key === "rumah" ? "Rumah" : REMINDER_CAT_META[key].label}
                      </span>
                    </span>
                  )
                )}
              </div>
            </div>

            <MonthCalendar
              monthKey={monthKey}
              selectedDay={selectedDay}
              todayDay={todayDay}
              onSelectDay={setSelectedDay}
              compact
              renderCellContent={(cell) => {
                const items = reminders.filter(
                  (r) => r.reminder_date === cell.dateKey
                );
                if (items.length === 0) return null;
                return (
                  <div className="flex items-center justify-center gap-0.5">
                    {items.slice(0, 3).map((r) => (
                      <span
                        key={r.id}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: r.is_done
                            ? "#B5BDC4"
                            : REMINDER_CAT_META[r.category].fg,
                        }}
                      />
                    ))}
                  </div>
                );
              }}
            />
          </div>

          <div className="relative z-10 mt-4 rounded-2xl border border-white/85 bg-white/85 p-3.5 shadow-2xs backdrop-blur-xs">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--theme-ink)]">
                Agenda {selectedDay} {formatMonthLabel(monthKey)}
              </span>
              <button
                type="button"
                onClick={openNewForSelectedDay}
                className="shrink-0 whitespace-nowrap rounded-full bg-[var(--theme-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--theme-soft-text)] transition hover:opacity-85"
              >
                + Tambah di tgl ini
              </button>
            </div>

            {dayReminders.length === 0 ? (
              <p className="text-xs text-[var(--theme-muted)]">
                Belum ada pengingat pada tanggal ini.
              </p>
            ) : (
              <div className="space-y-2">
                {dayReminders.map((rem) => {
                  const meta = REMINDER_CAT_META[rem.category];
                  return (
                    <div
                      key={rem.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--theme-border)] bg-white/95 px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleDone(rem.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            rem.is_done
                              ? "border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white"
                              : "border-[var(--theme-border)]"
                          }`}
                        >
                          {rem.is_done && <Check className="h-3 w-3" />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold leading-snug ${
                              rem.is_done
                                ? "line-through text-[var(--theme-muted)]"
                                : "text-[var(--theme-ink)]"
                            }`}
                          >
                            {rem.title}
                          </p>
                          <p className="text-[10px] text-[var(--theme-muted)]">
                            {rem.reminder_time ? `${rem.reminder_time} • ` : ""}
                            {meta.label} • {rem.created_by_name}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReminder(rem.id)}
                        className="shrink-0 rounded-lg p-1 text-[var(--theme-muted)] hover:text-red-600"
                        aria-label="Hapus agenda"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Daftar Seluruh Agenda Mendatang */}
        <section className="card-elevated relative overflow-hidden rounded-[24px] p-4 sm:p-5 lg:col-span-5">
          <Image
            src="/assets/watercolor-wash.jpg"
            alt=""
            width={900}
            height={600}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-18 mix-blend-multiply"
          />
          <Image
            src="/assets/botanical-olive.png"
            alt=""
            width={513}
            height={947}
            aria-hidden="true"
            className="pointer-events-none -bottom-10 -right-4 absolute h-44 w-auto select-none opacity-12"
          />

          <div className="relative z-10">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-[var(--theme-primary)]" />
                <h3 className="font-display text-lg text-[var(--theme-ink)]">
                  Semua Agenda Mendatang
                </h3>
              </div>
              <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-bold text-[var(--theme-muted)]">
                {upcomingReminders.length} total
              </span>
            </div>

            <div className="space-y-2.5">
              {upcomingReminders.map((rem) => {
                const meta = REMINDER_CAT_META[rem.category];
                return (
                  <div
                    key={rem.id}
                    className={`flex items-start justify-between gap-2.5 rounded-2xl border p-3 backdrop-blur-2xs transition ${
                      rem.is_done
                        ? "border-[var(--theme-border)] bg-white/65 opacity-65"
                        : "border-white/90 bg-white/92 shadow-2xs"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleDone(rem.id)}
                      className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          rem.is_done
                            ? "border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white"
                            : "border-[var(--theme-border)] bg-[var(--theme-surface-muted)]"
                        }`}
                      >
                        {rem.is_done && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-bold leading-snug ${
                            rem.is_done
                              ? "line-through text-[var(--theme-muted)]"
                              : "text-[var(--theme-ink)]"
                          }`}
                        >
                          {rem.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{ backgroundColor: meta.bg, color: meta.fg }}
                          >
                            {meta.label}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--theme-muted)]">
                            <CalendarClock className="h-3 w-3" />
                            {formatDateShort(rem.reminder_date)}
                            {rem.reminder_time ? ` • ${rem.reminder_time}` : ""}
                          </span>
                        </div>
                        {rem.notes && (
                          <p className="mt-1 text-[11px] text-[var(--theme-muted)]">
                            {rem.notes}
                          </p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(rem.id)}
                      className="shrink-0 rounded-lg p-1 text-[var(--theme-muted)] hover:text-red-600"
                      aria-label="Hapus agenda"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
              {upcomingReminders.length === 0 && (
                <p className="py-8 text-center text-xs text-[var(--theme-muted)]">
                  Belum ada agenda mendatang. Klik Tambah Agenda untuk mencatat.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Modal Tambah Agenda (Centered) */}
      {showAddModal && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => setShowAddModal(false)}
          >
            <form
              onSubmit={handleSubmit}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl sm:p-6"
            >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl text-[var(--theme-ink)]">
                  Tambah Pengingat Agenda
                </h3>
                <p className="text-xs text-[var(--theme-muted)]">
                  Terlihat di kalender Suami &amp; Istri
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-full p-1.5 text-[var(--theme-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                Judul agenda / pengingat
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Misal: Bayar pajak motor / Ganti oli / Arisan"
                className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                  Jam (opsional)
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[var(--theme-muted)]">
                Kategori agenda
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(REMINDER_CAT_META) as ReminderCategory[]).map(
                  (key) => {
                    const m = REMINDER_CAT_META[key];
                    const active = category === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCategory(key)}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          active
                            ? "border-[var(--theme-primary)] bg-[var(--theme-soft)] text-[var(--theme-ink)]"
                            : "border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-muted)]"
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Bawa STNK & uang Rp 150rb"
                className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-2xl bg-[var(--theme-primary)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Agenda"}
            </button>
          </form>
        </div>
        </ModalPortal>
      )}
    </div>
  );
}
