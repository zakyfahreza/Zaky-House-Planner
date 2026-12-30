const MONTHS_ID = [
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

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatCompactRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 1_000_000) {
    const jt = safe / 1_000_000;
    return `Rp${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1)} jt`;
  }
  if (Math.abs(safe) >= 1_000) {
    return `Rp${Math.round(safe / 1_000)} rb`;
  }
  return formatRupiah(safe);
}

export function getCurrentMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getTodayDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentPlanDay(date = new Date()): number {
  return Math.min(30, Math.max(1, date.getDate()));
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const mIdx = Number(mStr) - 1;
  const monthName = MONTHS_ID[mIdx] ?? mStr;
  return `${monthName} ${yStr}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split("-");
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return getCurrentMonthKey(d);
}

export function formatDateShort(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const [, mStr, dStr] = parts;
  const mIdx = Number(mStr) - 1;
  const shortMonth = (MONTHS_ID[mIdx] ?? mStr).slice(0, 3);
  return `${Number(dStr)} ${shortMonth}`;
}

export function formatSharedBaseNote(note?: string | null): string {
  if (!note) return "";
  return note.replace(/^belanja\s+pagi(?:\s+sekali)?\s*:\s*/i, "").trim();
}
