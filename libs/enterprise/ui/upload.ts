export function percent(loaded: number, size: number) {
  return size > 0
    ? Math.min(100, Math.max(0, Math.floor((100 * loaded) / size)))
    : 0;
}
export function fileSize(bytes: number) {
  const unit = bytes >= 1048576 ? 1048576 : bytes >= 1024 ? 1024 : 1;
  return (
    (bytes / unit).toLocaleString("fa", { maximumFractionDigits: 2 }) +
    " " +
    (unit === 1 ? "بایت" : unit === 1024 ? "کیلوبایت" : "مگابایت")
  );
}
export function validateFile(file: Pick<File, "name" | "size">, max: number) {
  if (!file.size) return "فایل خالی است.";
  if (file.size > max) return "بزرگ‌تر از حد مجاز";
  if (
    file.name.length > 160 ||
    !file.name.trim() ||
    /[\\/:\u0000-\u001f\u202e]/.test(file.name)
  )
    return "نام فایل مجاز نیست.";
  return "";
}
