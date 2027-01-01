export default function DiceFace({
  value,
  shaking,
}: {
  value: number | null;
  shaking?: boolean;
}) {
  return (
    <span
      className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-tavern-foam text-2xl font-bold text-tavern-ink shadow-inner ${
        shaking ? "animate-bounce" : ""
      }`}
      aria-label={value ? `${value} 点` : "摇晃中"}
    >
      {shaking || !value ? "?" : value}
    </span>
  );
}
