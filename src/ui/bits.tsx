// Small shared UI pieces.
import { Link } from "react-router-dom";
import { signOut } from "../auth/auth";
import { useI18n } from "../i18n/i18n";
import { useMe } from "../session";

export function Logo({ large = false }: { large?: boolean }) {
  const { t } = useI18n();
  return (
    <span className={large ? "logo logo--large" : "logo"}>
      <img src="/favicon.svg" alt="" width={large ? 40 : 28} height={large ? 40 : 28} />
      <span>{t("app.name")}</span>
    </span>
  );
}

export function LanguageToggle() {
  const { t, locale, setLocale } = useI18n();
  return (
    <button type="button" className="btn btn--ghost btn--sm" onClick={() => setLocale(locale === "ar" ? "en" : "ar")}>
      {t("nav.language")}
    </button>
  );
}

/** Header actions shared by chat and admin: admin/chat link, language, sign out. */
export function HeaderActions({ place }: { place: "chat" | "admin" }) {
  const { t } = useI18n();
  const me = useMe();
  return (
    <>
      {me.role === "admin" &&
        (place === "chat" ? (
          <Link className="btn btn--ghost btn--sm" to="/admin">
            {t("nav.admin")}
          </Link>
        ) : (
          <Link className="btn btn--ghost btn--sm" to="/">
            {t("nav.chat")}
          </Link>
        ))}
      {place === "chat" && <LanguageToggle />}
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => signOut()} title={me.email}>
        {t("nav.signOut")}
      </button>
    </>
  );
}

export function Loading() {
  const { t } = useI18n();
  return <p className="muted">{t("common.loading")}</p>;
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return <p className="error">{error instanceof Error ? error.message : String(error)}</p>;
}
