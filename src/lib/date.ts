const DAY_MS = 24 * 60 * 60 * 1000;

export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
}

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function dayKeyOffset(offset: number, base: Date = new Date()): string {
  return dayKey(addDays(base, offset));
}

export function startOfDay(date: Date = new Date()): number {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy.getTime();
}

export function endOfDay(date: Date = new Date()): number {
  return startOfDay(date) + DAY_MS - 1;
}

export function formatTurkishDate(date: Date = new Date()): string {
  const formatted = new Intl.DateTimeFormat('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatShortDate(timestamp: number): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(timestamp));
}

export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function formatMinutes(minutes: number): string {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} dk`;
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return rest === 0 ? `${hours} sa` : `${hours} sa ${rest} dk`;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function dueLabel(timestamp: number, now: number = Date.now()): string {
  const diff = timestamp - now;
  if (diff <= 0) return 'Şimdi';
  const minutes = Math.ceil(diff / 60000);
  if (minutes < 60) return `${minutes} dk sonra`;
  const hours = Math.ceil(minutes / 60);
  if (hours < 20) return `${hours} saat sonra`;
  const days = Math.ceil(hours / 24);
  if (days <= 1) return 'Yarın';
  if (days < 7) return `${days} gün sonra`;
  if (days < 30) return `${Math.ceil(days / 7)} hafta sonra`;
  return `${Math.ceil(days / 30)} ay sonra`;
}

export function dayOfYear(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date.getTime() - start.getTime()) / DAY_MS);
}

export function greetingForHour(hour: number = new Date().getHours()): string {
  if (hour < 6) return 'İyi geceler';
  if (hour < 12) return 'Günaydın';
  if (hour < 18) return 'İyi günler';
  return 'İyi akşamlar';
}
