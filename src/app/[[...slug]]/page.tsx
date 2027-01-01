"use client";

import { useEffect, useState } from "react";
import { BrowserRouter } from "react-router-dom";
import App from "../../App.tsx";
import { registerPwa } from "../../lib/pwa.ts";

export default function CatchAllPage() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
    registerPwa();
  }, []);

  if (!ready) return null;

  return (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
}
