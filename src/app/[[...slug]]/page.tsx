"use client";

import { useEffect, useState } from "react";
import { BrowserRouter } from "react-router-dom";
import App from "../../App.tsx";
import { I18nProvider } from "../../i18n/I18nProvider.tsx";
import { registerPwa } from "../../lib/pwa.ts";

export default function CatchAllPage() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
    registerPwa();
  }, []);

  if (!ready) return null;

  return (
    <I18nProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </I18nProvider>
  );
}
