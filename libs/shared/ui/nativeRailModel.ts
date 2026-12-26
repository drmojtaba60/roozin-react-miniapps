export function railLayout(
  width: number,
  minimum: number,
  limit: number,
  count: number,
  gap = 16,
) {
  const visible = Math.max(
    1,
    Math.min(count, limit, Math.floor((width + gap) / (minimum + gap))),
  );
  return {
    visible,
    last: Math.max(0, count - visible),
    stride: (width + gap) / visible,
  };
}

export function railDestination(
  key: string,
  index: number,
  last: number,
  visible: number,
  rtl: boolean,
) {
  const step = rtl ? -1 : 1;
  switch (key) {
    case "ArrowLeft":
      return index - step;
    case "ArrowRight":
      return index + step;
    case "Home":
      return 0;
    case "End":
      return last;
    case "PageDown":
      return index + visible;
    case "PageUp":
      return index - visible;
    default:
      return undefined;
  }
}
export function clampRail(index: number, last: number) {
  return Math.min(last, Math.max(0, Math.round(index)));
}
