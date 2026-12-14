export function won(n: number | null | undefined): string {
  if (n == null || !isFinite(n) || n <= 0) return '-';
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원';
}

/** 650000 -> "65만", 1234000 -> "123.4만" */
export function man(n: number | null | undefined): string {
  if (n == null || !isFinite(n) || n <= 0) return '-';
  if (n < 10000) return won(n);
  const v = n / 10000;
  const s = v >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10);
  return s + '만';
}

export function pct(a: number, b: number): number {
  if (!a || !b) return 0;
  return Math.round(((a - b) / b) * 1000) / 10;
}

export function ago(t: number | null | undefined): string {
  if (!t) return '';
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return '방금';
  if (s < 3600) return Math.floor(s / 60) + '분 전';
  if (s < 86400) return Math.floor(s / 3600) + '시간 전';
  return Math.floor(s / 86400) + '일 전';
}

export function md(t: number): string {
  const d = new Date(t);
  return d.getMonth() + 1 + '/' + d.getDate();
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
