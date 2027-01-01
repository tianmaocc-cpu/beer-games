import type { ButtonHTMLAttributes } from "react";

export default function PrimaryButton({
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`min-h-12 w-full rounded-2xl bg-tavern-gold px-4 text-base font-semibold text-tavern-ink active:brightness-95 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
