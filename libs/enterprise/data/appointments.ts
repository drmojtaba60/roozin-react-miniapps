import type { Scope } from "./memberApi";
import { invalid, record, request } from "./http.ts";
export const kinds = {
  work: "کاری",
  personal: "شخصی",
  online: "آنلاین",
  health: "سلامت",
};
export type Kind = keyof typeof kinds;
export type Details = {
  day: string;
  start: number;
  end: number;
  title: string;
  kind: Kind;
  place: string;
  notes: string;
};
export type Appointment = { id: number; version: number; details: Details };
function integer(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n);
}
function kindKey(k: unknown): k is Kind {
  return typeof k === "string" && Object.hasOwn(kinds, k);
}
export function mapAppointment(v: unknown): Appointment {
  if (!record(v) || !record(v.details)) return invalid();
  const { id, version } = v,
    { day, start, end, title, kind, place, notes } = v.details;
  if (
    !integer(id) ||
    id < 1 ||
    !integer(version) ||
    version < 1 ||
    !integer(start) ||
    !integer(end) ||
    start < 0 ||
    start >= end ||
    end > 1440 ||
    typeof day !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day ||
    !kindKey(kind) ||
    typeof title !== "string" ||
    typeof place !== "string" ||
    typeof notes !== "string"
  )
    return invalid();
  return {
    id,
    version,
    details: { day, start, end, title, kind, place, notes },
  };
}
export function schedule(scope: Scope, personal: boolean) {
  const url = scope + (personal ? "/events" : "/appointments");
  return {
    async list(from: string, until: string, signal: AbortSignal) {
      return await request({ url, params: { from, until }, signal }, (v) =>
        Array.isArray(v) ? v.map(mapAppointment) : invalid(),
      );
    },
    async save(data: Details, row?: Appointment) {
      if (!row)
        return await request({ url, method: "POST", data }, mapAppointment);
      return await request(
        {
          url: url + "/" + row.id,
          method: "PUT",
          params: { version: row.version },
          data,
        },
        mapAppointment,
      );
    },
    async remove(row: Appointment) {
      await request(
        {
          url: url + "/" + row.id,
          params: { version: row.version },
          method: "DELETE",
        },
        (_, status) => {
          if (status !== 204) invalid();
        },
      );
    },
  };
}
