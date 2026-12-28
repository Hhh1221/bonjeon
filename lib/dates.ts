const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function kstNow(): Date {
  return new Date(Date.now() + KST_OFFSET_MS);
}

export function parseUtcDate(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(ymd: string, days: number): string {
  const date = parseUtcDate(ymd);
  date.setUTCDate(date.getUTCDate() + days);
  return formatYmd(date);
}

export function formatEditionKo(weekStart: string): string {
  if (!weekStart) return "에디션 기록";
  const [y, m, d] = weekStart.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

export function formatEditionDot(weekStart: string): string {
  if (!weekStart) return "";
  return weekStart.replaceAll("-", ".");
}

function isoWeekYearAndNumber(date: Date): { year: number; week: number } {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: tmp.getUTCFullYear(), week };
}

export function editionWeekLabel(weekStart: string): string {
  const monday = parseUtcDate(addDays(weekStart, 1));
  const { year, week } = isoWeekYearAndNumber(monday);
  return `${year}-${String(week).padStart(2, "0")}`;
}

export function weekStartFromEditionLabel(label: string): string | null {
  const match = /^(\d{4})-(\d{2})$/.exec(label);
  if (!match) return null;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const day = jan4.getUTCDay() || 7;
  const mondayWeek1 = new Date(jan4);
  mondayWeek1.setUTCDate(jan4.getUTCDate() - day + 1);
  const monday = new Date(mondayWeek1);
  monday.setUTCDate(mondayWeek1.getUTCDate() + (week - 1) * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() - 1);
  return formatYmd(sunday);
}

export function isWeekStart(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isEditionLabel(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value);
}

export function resolveWeekParam(value: string): string | null {
  if (isWeekStart(value)) return value;
  if (isEditionLabel(value)) return weekStartFromEditionLabel(value);
  return null;
}

export function isSundayKst(): boolean {
  return kstNow().getUTCDay() === 0;
}

const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"];

export function upcomingSaturdayYmd(from = kstNow()): string {
  const day = from.getUTCDay();
  const add = (6 - day + 7) % 7;
  const date = new Date(from);
  date.setUTCDate(from.getUTCDate() + add);
  return formatYmd(date);
}

export function isYmd(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isHm(value: string): boolean {
  return /^\d{2}:\d{2}$/.test(value);
}

export function formatMeetDateKo(ymd: string): string {
  if (!isYmd(ymd)) return ymd;
  const [, m, d] = ymd.split("-").map(Number);
  const weekday = WEEKDAY_KO[parseUtcDate(ymd).getUTCDay()];
  return `${m}월 ${d}일(${weekday})`;
}

export function formatMeetWhen(ymd: string, hm: string): string {
  const date = isYmd(ymd) ? formatMeetDateKo(ymd) : ymd;
  return `${date} ${hm}`.trim();
}
