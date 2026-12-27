export const instruments = [
  ["GOLD_18K_IRR", "طلای ۱۸ عیار", "gram", "گرم"],
  ["COIN_EMAMI_IRR", "سکه امامی", "coin", "سکه"],
  ["USD_IRR_FREE", "دلار آمریکا", "unit", "دلار"],
  ["EUR_IRR_FREE", "یورو", "unit", "یورو"],
  ["GBP_IRR_FREE", "پوند انگلیس", "unit", "پوند"],
  ["USDT_IRR", "تتر", "unit", "تتر"],
] as const;
export const source =
  "https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/popular.json";
export function parseRates(payload: unknown, now = Date.now()) {
  if (
    !payload ||
    typeof payload !== "object" ||
    !("data" in payload) ||
    !Array.isArray(payload.data)
  )
    throw Error("data");
  const rows: unknown[] = payload.data;
  return instruments.map(([symbol, name, unit, label]) => {
    const r = rows.find(
      (x): x is Record<string, unknown> =>
        !!x && typeof x === "object" && "symbol" in x && x.symbol === symbol,
    );
    if (
      !r ||
      r.unit !== unit ||
      r.unit_size !== 1 ||
      !["IRT", "IRR"].includes(String(r.currency))
    )
      throw Error(symbol);
    const at = typeof r.timestamp === "string" ? Date.parse(r.timestamp) : NaN;
    const value = (v: unknown) =>
      typeof v === "number" && Number.isFinite(v) && v > 0
        ? v / (r.currency === "IRR" ? 10 : 1)
        : null;
    const price = value(r.price);
    if (!price || !Number.isFinite(at) || at > now + 300000)
      throw Error(symbol);
    const low = value(r.low),
      high = value(r.high);
    return {
      symbol,
      name,
      label,
      price,
      at,
      low,
      high,
      change:
        typeof r.change_pct === "number" && Number.isFinite(r.change_pct)
          ? r.change_pct
          : null,
    };
  });
}
export function amount(raw: string) {
  const text = raw
    .trim()
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15))
    .replace("٫", ".");
  return /^\d{1,7}(\.\d{1,5})?$/.test(text) ? Number(text) : null;
}
