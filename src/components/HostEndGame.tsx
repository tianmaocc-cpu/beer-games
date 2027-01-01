import { useState } from "react";

export default function HostEndGame({ onEnd }: { onEnd: () => void }) {
  const [armed, setArmed] = useState(false);

  return (
    <button
      type="button"
      className={`mt-4 min-h-12 w-full text-sm ${armed ? "rounded-2xl border border-tavern-amber text-tavern-amber" : "text-tavern-foam/50"}`}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        onEnd();
      }}
    >
      {armed ? "再点一次，确认去结算" : "结束这局，去结算"}
    </button>
  );
}
