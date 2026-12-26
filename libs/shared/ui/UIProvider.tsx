import type { ReactNode } from "react";
import { Direction, Tooltip as T } from "radix-ui";
import { Toaster } from "sonner";
export { toast } from "sonner";
export function UIProvider({
  children,
  dir = "rtl",
}: {
  children: ReactNode;
  dir?: "rtl" | "ltr";
}) {
  return (
    <Direction.Provider dir={dir}>
      <T.Provider delayDuration={350}>
        {children}
        <Toaster
          offset={{ top: 88 }}
          mobileOffset={{ top: 154 }}
          dir={dir}
          position="bottom-center"
          toastOptions={{ className: "rz-toast" }}
        />
      </T.Provider>
    </Direction.Provider>
  );
}
