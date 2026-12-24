/** مبلغ نهایی به نزدیک‌ترین تومان گرد می‌شود. */
export function salePrice(price: number, discount = 0) {
  if (
    !Number.isSafeInteger(price) ||
    price < 0 ||
    !Number.isFinite(discount) ||
    discount < 0 ||
    discount > 100
  )
    throw new RangeError("قیمت یا درصد تخفیف نامعتبر است");
  return Math.round(price * ((100 - discount) / 100));
}
