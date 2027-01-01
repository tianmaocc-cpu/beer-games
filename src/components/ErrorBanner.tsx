import { formatError } from "../i18n/format.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";

export default function ErrorBanner({ error }: { error: unknown }) {
  const { t } = useI18n();
  const text = formatError(error, t);
  if (!text) return null;
  return (
    <p
      role="alert"
      className="mt-3 rounded-2xl border border-tavern-amber/50 bg-tavern-amber/15 px-4 py-3 text-sm leading-6 text-tavern-foam"
    >
      {text}
    </p>
  );
}
