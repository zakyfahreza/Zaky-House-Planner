"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { ResponsiveModalShell } from "@/components/ModalPortal";
import { getTodayDateString } from "@/lib/format";

interface DatePickerFieldProps {
  value: string;
  onChange: (dateStr: string) => void;
  className?: string;
  ariaLabel?: string;
}

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const WEEKDAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function parseYmd(ymd: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (m) {
    return {
      year: Number(m[1]),
      month: Number(m[2]),
      day: Number(m[3]),
    };
  }
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

function toYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatReadableDateId(ymd: string): string {
  const { year, month, day } = parseYmd(ymd);
  return `${day} ${MONTH_NAMES_ID[month - 1] ?? ""} ${year}`;
}

export function DatePickerField({
  value,
  onChange,
  className = "",
  ariaLabel = "Pilih tanggal",
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const parsedValue = parseYmd(value || getTodayDateString());
  const [viewYear, setViewYear] = useState(parsedValue.year);
  const [viewMonth, setViewMonth] = useState(parsedValue.month);

  const todayStr = getTodayDateString();

  function openPicker() {
    const cur = parseYmd(value || todayStr);
    setViewYear(cur.year);
    setViewMonth(cur.month);
    setOpen(true);
  }

  function shiftMonth(delta: number) {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setViewYear(y);
    setViewMonth(m);
  }

  const cells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth, 0).getDate();
    const prevTotalDays = new Date(viewYear, viewMonth - 1, 0).getDate();

    const list: Array<{
      dateStr: string;
      day: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = firstWeekday - 1; i >= 0; i--) {
      const d = prevTotalDays - i;
      const pm = viewMonth === 1 ? 12 : viewMonth - 1;
      const py = viewMonth === 1 ? viewYear - 1 : viewYear;
      list.push({ dateStr: toYmd(py, pm, d), day: d, inCurrentMonth: false });
    }

    for (let d = 1; d <= totalDays; d++) {
      list.push({
        dateStr: toYmd(viewYear, viewMonth, d),
        day: d,
        inCurrentMonth: true,
      });
    }

    const trailing = (7 - (list.length % 7)) % 7;
    for (let d = 1; d <= trailing; d++) {
      const nm = viewMonth === 12 ? 1 : viewMonth + 1;
      const ny = viewMonth === 12 ? viewYear + 1 : viewYear;
      list.push({ dateStr: toYmd(ny, nm, d), day: d, inCurrentMonth: false });
    }

    return list;
  }, [viewYear, viewMonth]);

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        aria-label={ariaLabel}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-left text-sm font-medium text-[var(--theme-ink)] outline-none transition hover:border-[var(--theme-soft-strong)] hover:bg-white focus:border-[var(--theme-primary)] focus:bg-white ${className}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-[var(--theme-primary)]" />
          <span className="truncate tabular-nums">
            {formatReadableDateId(value || todayStr)}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--theme-muted)]" />
      </button>

      {open && (
        <ResponsiveModalShell
          onClose={() => setOpen(false)}
          maxWidthClass="max-w-[340px]"
          zIndexClass="z-[100]"
          cardClassName="relative overflow-hidden rounded-[26px] border border-[var(--theme-soft-strong)] bg-white p-4 shadow-2xl"
        >
          <Image
            src="/assets/watercolor-wash.jpg"
            alt=""
            width={600}
            height={400}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-15 mix-blend-multiply"
          />

          <div className="relative z-10">
            {/* Header Bulan & Tahun */}
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--theme-border)] pb-3">
              <div>
                <p className="text-[10.5px] font-bold text-[var(--theme-primary)]">
                  Pilih Tanggal
                </p>
                <h4 className="font-display text-lg leading-tight text-[var(--theme-ink)]">
                  {MONTH_NAMES_ID[viewMonth - 1]}{" "}
                  <span className="italic text-[var(--theme-primary)]">
                    {viewYear}
                  </span>
                </h4>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--theme-border)] bg-white text-[var(--theme-muted)] transition hover:bg-[var(--theme-soft)] hover:text-[var(--theme-ink)]"
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--theme-border)] bg-white text-[var(--theme-muted)] transition hover:bg-[var(--theme-soft)] hover:text-[var(--theme-ink)]"
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="ml-0.5 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                  aria-label="Tutup kalender"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Nama Hari */}
            <div className="mb-1.5 grid grid-cols-7 text-center">
              {WEEKDAYS_ID.map((w) => (
                <span
                  key={w}
                  className="py-1 text-[11px] font-bold text-[var(--theme-muted)]"
                >
                  {w}
                </span>
              ))}
            </div>

            {/* Grid Tanggal */}
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell) => {
                const isSelected = cell.dateStr === value;
                const isToday = cell.dateStr === todayStr;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => {
                      onChange(cell.dateStr);
                      setOpen(false);
                    }}
                    className={`flex h-9 w-full items-center justify-center rounded-xl text-xs font-bold tabular-nums transition ${
                      isSelected
                        ? "bg-[var(--theme-primary)] text-white shadow-xs"
                        : isToday
                        ? "border border-[var(--theme-primary)] bg-[var(--theme-soft)]/70 text-[var(--theme-primary)]"
                        : cell.inCurrentMonth
                        ? "text-[var(--theme-ink)] hover:bg-[var(--theme-soft)]"
                        : "text-[var(--theme-muted)]/45 hover:bg-[var(--theme-surface-muted)]"
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Footer Aksi */}
            <div className="mt-3 flex items-center justify-between border-t border-[var(--theme-border)] pt-3">
              <button
                type="button"
                onClick={() => {
                  onChange(todayStr);
                  setOpen(false);
                }}
                className="rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)] px-3 py-1.5 text-xs font-bold text-[var(--theme-soft-text)] transition hover:opacity-90"
              >
                Hari ini
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
              >
                Batal
              </button>
            </div>
          </div>
        </ResponsiveModalShell>
      )}
    </>
  );
}
