export function formatWon(won: number): string {
  const abs = Math.abs(Math.round(won));
  if (abs >= 100_000_000) {
    const eok = abs / 100_000_000;
    const text = Number.isInteger(eok) ? String(eok) : eok.toFixed(1).replace(/\.0$/, "");
    return `${text}억 원`;
  }
  if (abs >= 10_000) {
    return `${Math.round(abs / 10_000).toLocaleString("ko-KR")}만 원`;
  }
  return `${abs.toLocaleString("ko-KR")}원`;
}

export function formatBudgetManwon(manwon: number): string {
  return formatWon(manwon * 10_000);
}

export function formatPct(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatMan(won: number): string {
  const abs = Math.abs(Math.round(won));
  if (abs >= 100_000_000) {
    const eok = abs / 100_000_000;
    const text = Number.isInteger(eok) ? String(eok) : eok.toFixed(1).replace(/\.0$/, "");
    return `${text}억`;
  }
  return `${Math.round(abs / 10_000).toLocaleString("ko-KR")}만`;
}
