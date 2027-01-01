import type { ReactNode } from "react";
import LanguageSwitcher from "./LanguageSwitcher.tsx";

export default function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-tavern-ink text-tavern-foam">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 safe-pad">
        <div className="flex items-center justify-end">
          <LanguageSwitcher />
        </div>
        {children}
      </div>
    </div>
  );
}
