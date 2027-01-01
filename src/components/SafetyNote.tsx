export default function SafetyNote({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-center text-xs leading-5 text-tavern-foam/60">
        适量饮酒。不想喝可以过，换成喝水或趣味惩罚也行。
      </p>
    );
  }
  return (
    <div className="rounded-2xl border border-tavern-foam/15 bg-tavern-wood/80 px-4 py-3 text-sm leading-6 text-tavern-foam/80">
      适量饮酒，玩得开心就好。默认一口；随时可以「过」，用水或别的惩罚代替。别劝酒、别灌醉。
    </div>
  );
}
