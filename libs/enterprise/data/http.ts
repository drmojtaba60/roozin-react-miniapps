import axios from "axios";

export const api = "/api/v1/";
const client = axios.create({
  baseURL: api,
  timeout: 25000,
  headers: { "X-Madar": "1" },
  allowAbsoluteUrls: false,
});

type Kind =
  "http" | "network" | "timeout" | "cancelled" | "invalid" | "unexpected";
export class HttpError extends Error {
  readonly kind: Kind;
  readonly status: number;
  constructor(kind: Kind, message: string, status = 0) {
    super(message);
    this.name = "HttpError";
    this.kind = kind;
    this.status = status;
  }
}
export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
const messages: Record<number, string> = {
  400: "اطلاعات ارسالی را بررسی کنید.",
  401: "ورود لازم است یا اطلاعات ورود درست نیست.",
  403: "مجوز دسترسی ندارید.",
  404: "اطلاعات پیدا نشد.",
  409: "اطلاعات تغییر کرده است. صفحه را تازه کنید.",
  413: "فایل بزرگ‌تر از حد مجاز است.",
  415: "نوع فایل قابل قبول نیست.",
  429: "تلاش‌های زیاد. یک دقیقه دیگر امتحان کنید.",
};
export function apiError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  if (axios.isCancel(error))
    return new HttpError("cancelled", "درخواست لغو شد.");
  if (!axios.isAxiosError<unknown>(error))
    return new HttpError("unexpected", "خطای غیرمنتظره رخ داد.");
  if (error.response) {
    const { status, data } = error.response;
    const detail =
      status < 500 &&
      record(data) &&
      typeof data.detail === "string" &&
      data.detail.trim();
    return new HttpError(
      "http",
      detail || messages[status] || "سرور نتوانست درخواست را انجام دهد.",
      status,
    );
  }
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT")
    return new HttpError("timeout", "مهلت پاسخ سرور تمام شد.");
  return new HttpError(
    "network",
    "اتصال به سرور برقرار نشد. اینترنت و وضعیت API را بررسی کنید.",
  );
}
export function invalid(): never {
  throw new HttpError("invalid", "ساختار پاسخ سرور معتبر نیست.");
}
type RequestOptions<D> = {
  timeout?: number;
  headers?: Record<string, string>;
  url: string;
  method?: "GET" | "PUT" | "POST" | "DELETE";
  params?: Record<string, string | number>;
  data?: D;
  onUploadProgress?: import("axios").AxiosRequestConfig<D>["onUploadProgress"];
  signal?: AbortSignal;
};
export async function request<T, D = never>(
  options: RequestOptions<D>,
  map: (data: unknown, status: number) => T,
): Promise<T> {
  try {
    const response = await client.request<
      unknown,
      import("axios").AxiosResponse<unknown, D>,
      D
    >(options);
    return map(response.data, response.status);
  } catch (error) {
    throw apiError(error);
  }
}
