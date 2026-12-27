import { useEffect } from "react";
import { create } from "zustand";
import type { Member } from "./memberApi";
export { api, HttpError, apiError } from "./http";
export { memberApi, type Login, type Member, type Scope } from "./memberApi";
export const useMember = create<{
  member?: Member;
  change: (member?: Member) => void;
}>((set) => ({ change: (member) => set({ member }) }));
export function signalChange() {
  if ("BroadcastChannel" in window) {
    const c = new BroadcastChannel("madar-members");
    c.postMessage("update");
    c.close();
  }
}
export function useRefresh(refresh: () => void) {
  useEffect(() => {
    const channel =
      "BroadcastChannel" in window
        ? new BroadcastChannel("madar-members")
        : null;
    if (channel) channel.onmessage = refresh;
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      channel?.close();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [refresh]);
}
