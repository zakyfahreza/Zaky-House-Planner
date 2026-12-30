"use client";

import type { ReactNode } from "react";

export interface CalendarDayMeta {
  day: number;
  isCurrentMonth: boolean;
  dateKey: string;
}

const WEEKDAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function buildMonthGrid(monthKey: string): CalendarDayMeta[] {
  const [yStr, mStr] = monthKey.split("-");
  const year = Number(yStr) || 2026;
  const monthIdx = (Number(mStr) || 1) - 1;

  const firstDay = new Date(year, monthIdx, 1);
  const startDow = firstDay.getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIdx, 0).getDate();

  const cells: CalendarDayMeta[] = [];

  for (let i = startDow - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = new Date(year, monthIdx - 1, d);
    const key = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, isCurrentMonth: false, dateKey: key });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, isCurrentMonth: true, dateKey: key });
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    for (let d = 1; d <= needed; d++) {
      const nextDate = new Date(year, monthIdx + 1, d);
      const key = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, isCurrentMonth: false, dateKey: key });
    }
  }

  return cells;
}

interface MonthCalendarProps {
  monthKey: string;
  selectedDay: number;
  todayDay?: number;
  onSelectDay: (day: number) => void;
  renderCellContent?: (cell: CalendarDayMeta, isSelected: boolean) => ReactNode;
  compact?: boolean;
}

export function MonthCalendar({
  monthKey,
  selectedDay,
  todayDay,
  onSelectDay,
  renderCellContent,
  compact = false,
}: MonthCalendarProps) {
  const cells = buildMonthGrid(monthKey);

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 text-center">
        {WEEKDAYS_ID.map((w) => (
          <div
            key={w}
            className="py-1 text-[11px] font-bold text-[var(--theme-muted)]"
          >
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell.isCurrentMonth) {
            return (
              <div
                key={`out-${idx}`}
                className={`flex flex-col items-center justify-center rounded-2xl text-center text-[var(--theme-muted)]/40 ${
                  compact
                    ? "min-h-[44px] py-1.5"
                    : "min-h-[72px] p-1.5 sm:min-h-[88px]"
                }`}
              >
                <span className="text-xs font-medium tabular-nums">
                  {cell.day}
                </span>
              </div>
            );
          }

          const isSelected = cell.day === selectedDay;
          const isToday = todayDay !== undefined && cell.day === todayDay;

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDay(cell.day)}
              className={`group flex flex-col rounded-2xl border text-left transition ${
                compact
                  ? "min-h-[46px] items-center justify-center px-1 py-1.5 sm:min-h-[54px]"
                  : "min-h-[72px] items-stretch justify-start p-1.5 sm:min-h-[88px] sm:p-2"
              } ${
                isSelected
                  ? "border-[var(--theme-primary)] bg-white shadow-sm ring-2 ring-[var(--theme-soft-strong)]"
                  : "border-white/85 bg-white/88 shadow-[0_2px_8px_-4px_rgba(47,65,86,0.12)] hover:border-[var(--theme-soft-strong)] hover:bg-white"
              }`}
            >
              <div
                className={`flex items-center ${
                  compact ? "justify-center" : "justify-between"
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums transition ${
                    isSelected
                      ? "bg-[var(--theme-primary)] text-white shadow-xs"
                      : isToday
                      ? "bg-[var(--theme-soft)] text-[var(--theme-soft-text)] ring-1 ring-[var(--theme-primary)]/35"
                      : "text-[var(--theme-ink)]"
                  }`}
                >
                  {cell.day}
                </span>
              </div>

              {renderCellContent && (
                <div className={compact ? "mt-1 w-full" : "mt-1.5 w-full"}>
                  {renderCellContent(cell, isSelected)}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
