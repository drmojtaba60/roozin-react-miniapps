import { invalid, record, request } from "./http.ts";
export type Scope = "customer" | "admin";
export type Member = {
  id: number;
  name: string;
  email: string;
  role: Scope;
  city: string;
  version: number;
  hasAvatar: boolean;
};
export type Login = { demo: true } | { email: string; password: string };
export type ProfileInput = Pick<Member, "name" | "city" | "version">;
export type UserQuery = { q: string; page: number; size: number };

function count(value: unknown, min: number): value is number {
  return (
    typeof value === "number" && Number.isSafeInteger(value) && value >= min
  );
}
export function mapMember(value: unknown): Member {
  if (!record(value)) return invalid();
  const { id, name, email, role, city, version, hasAvatar } = value;
  if (
    !count(id, 1) ||
    !count(version, 1) ||
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    typeof city !== "string" ||
    typeof hasAvatar !== "boolean" ||
    (role !== "customer" && role !== "admin")
  )
    return invalid();
  return {
    id,
    name: name.trim(),
    email,
    role,
    city: city.trim(),
    version,
    hasAvatar,
  };
}
export function mapPage(value: unknown) {
  if (
    !record(value) ||
    !Array.isArray(value.items) ||
    !count(value.total, 0) ||
    value.items.length > value.total
  )
    return invalid();
  return { items: value.items.map(mapMember), total: value.total };
}
export const memberApi = {
  async health() {
    return await request({ url: "health" }, (data) => {
      if (!record(data) || typeof data.demo !== "boolean") return invalid();
      return { demo: data.demo };
    });
  },
  async me(scope: Scope) {
    return await request({ url: scope + "/me" }, mapMember);
  },
  async login(scope: Scope, data: Login) {
    return await request(
      { url: scope + "/login", method: "POST", data },
      mapMember,
    );
  },
  async logout(scope: Scope) {
    await request({ url: scope + "/logout", method: "POST" }, (_, status) => {
      if (status !== 204) invalid();
    });
  },
  async save({ name, city, version }: ProfileInput) {
    return await request(
      { url: "customer/me", method: "PUT", data: { name, city, version } },
      mapMember,
    );
  },
  async upload(version: number, blob: Blob) {
    const data = new FormData();
    data.append("avatar", blob, "avatar.jpg");
    return await request(
      { url: "customer/me/avatar", method: "POST", params: { version }, data },
      mapMember,
    );
  },
  async remove(version: number) {
    return await request(
      { url: "customer/me/avatar", method: "DELETE", params: { version } },
      mapMember,
    );
  },
  async users(params: UserQuery, signal?: AbortSignal) {
    return await request({ url: "admin/users", params, signal }, mapPage);
  },
};
