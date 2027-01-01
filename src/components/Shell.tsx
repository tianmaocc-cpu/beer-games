import type { ReactNode } from "react";

export default function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-tavern-ink text-tavern-foam">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 safe-pad">
        {children}
      </div>
    </div>
  );
}
