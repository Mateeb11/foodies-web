// Small shared UI pieces.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { signOut } from "../auth/auth";
import { useI18n } from "../i18n/i18n";
import { useMe } from "../session";
import { useTheme } from "../theme";
import { Icon, type IconName } from "./icons";

export function Logo({ large = false }: { large?: boolean }) {
  const { t } = useI18n();
  return (
    <span className={large ? "logo logo--large" : "logo"}>
      <img src="/favicon.svg" alt="" width={large ? 40 : 28} height={large ? 40 : 28} />
      <span>{t("app.name")}</span>
    </span>
  );
}

/** Icon + text label; on small screens only the icon shows, so the button must carry `aria-label={label}`. */
export function IconLabel({ icon, label }: { icon: IconName; label: string }) {
  return (
    <>
      <Icon name={icon} />
      <span className="hide-sm">{label}</span>
    </>
  );
}

export function LanguageToggle() {
  const { t, locale, setLocale } = useI18n();
  const other = locale === "ar" ? "en" : "ar";
  return (
    <button type="button" className="btn btn--ghost btn--sm" lang={other} aria-label={t("nav.language")} onClick={() => setLocale(other)}>
      <IconLabel icon="languages" label={t("nav.language")} />
      <span className="show-sm" aria-hidden="true">
        {other === "en" ? "EN" : "ع"}
      </span>
    </button>
  );
}

export function ThemeToggle() {
  const { t } = useI18n();
  const { theme, toggle } = useTheme();
  const label = theme === "dark" ? t("nav.themeLight") : t("nav.themeDark");
  return (
    <button type="button" className="btn btn--ghost btn--icon" onClick={toggle} aria-label={label} title={label}>
      <Icon name={theme === "dark" ? "sun" : "moon"} />
    </button>
  );
}

/** Header actions shared by chat and admin: theme, language (chat only), sign out. Admins never see the chat. */
export function HeaderActions({ place }: { place: "chat" | "admin" }) {
  const { t } = useI18n();
  const me = useMe();
  return (
    <>
      <ThemeToggle />
      {place === "chat" && <LanguageToggle />}
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => signOut()} title={me.email} aria-label={t("nav.signOut")}>
        <IconLabel icon="logOut" label={t("nav.signOut")} />
      </button>
    </>
  );
}

export function Spinner() {
  const { t } = useI18n();
  return <div className="spinner" role="status" aria-label={t("common.loading")} />;
}

/** Full-page centred state (auth gate, lazy routes, cold start). */
export function Splash({ children }: { children?: ReactNode }) {
  return (
    <div className="splash" aria-live="polite">
      <Logo large />
      {children ?? <Spinner />}
    </div>
  );
}

export function Loading() {
  const { t } = useI18n();
  return <p className="muted">{t("common.loading")}</p>;
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return <p className="error">{errorMessage(error)}</p>;
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** "83%", or "—" when there is nothing to divide. */
export function pct(n: number | null | undefined): string {
  return n == null ? "—" : `${Math.round(n)}%`;
}

/** KPI tile (admin); with `to` it links to the detail page. */
export function Tile({ value, label, sub, to }: { value: ReactNode; label: string; sub?: string; to?: string }) {
  const body = (
    <>
      <span className="stat__value">{value}</span>
      <span className="stat__label">{label}</span>
      {sub && <span className="stat__sub">{sub}</span>}
    </>
  );
  return to ? (
    <Link to={to} className="stat stat--link">
      {body}
    </Link>
  ) : (
    <div className="stat">{body}</div>
  );
}
