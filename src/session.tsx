import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { api } from "./api/api";
import { ApiError } from "./api/client";
import type { Me } from "./api/types";
import { signOut, useSession } from "./auth/auth";
import { useAdoptProfileLocale, useI18n } from "./i18n/i18n";
import { Logo } from "./ui/bits";

const MeContext = createContext<Me | null>(null);

export function useMe(): Me {
  const me = useContext(MeContext);
  if (!me) throw new Error("useMe() outside RequireAuth");
  return me;
}

function Splash({ children }: { children: ReactNode }) {
  return (
    <div className="splash" aria-live="polite">
      <Logo large />
      {children}
    </div>
  );
}

/** Signed-in gate: loads GET /me once and provides it to the app. */
export function RequireAuth() {
  const { ready, signedIn } = useSession();
  const { t } = useI18n();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);

  const load = useCallback(() => {
    setError(null);
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), 4000);
    const started = Date.now();
    // While the free-tier server wakes up, requests fail or get a 502/503: keep retrying for ~90 s.
    const attempt = (): Promise<Me> =>
      api.me().catch(async (e: unknown) => {
        const waking = e instanceof ApiError && (e.status === 0 || e.status >= 502);
        if (!waking || Date.now() - started > 90_000) throw e;
        setSlow(true);
        await new Promise((r) => setTimeout(r, 3000));
        return attempt();
      });
    attempt()
      .then(setMe)
      .catch((e: Error) => setError(e.message))
      .finally(() => clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (signedIn) load();
    else setMe(null);
  }, [signedIn, load]);

  useAdoptProfileLocale(me?.locale);

  if (!ready) return <Splash><div className="spinner" role="status" aria-label={t("common.loading")} /></Splash>;
  if (!signedIn) return <Navigate to="/login" replace />;
  if (error) {
    return (
      <Splash>
        <p className="error splash__error">{error}</p>
        <div className="row">
          <button className="btn btn--primary" onClick={load}>
            {t("chat.retry")}
          </button>
          <button className="btn" onClick={() => signOut()}>
            {t("nav.signOut")}
          </button>
        </div>
      </Splash>
    );
  }
  if (!me) {
    return (
      <Splash>
        <div className="spinner" role="status" aria-label={t("common.loading")} />
        {slow && (
          <div className="splash__note">
            <p className="splash__title">{t("common.wakingTitle")}</p>
            <p className="muted small">{t("common.waking")}</p>
          </div>
        )}
      </Splash>
    );
  }
  return (
    <MeContext.Provider value={me}>
      <Outlet />
    </MeContext.Provider>
  );
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const me = useMe();
  return me.role === "admin" ? <>{children}</> : <Navigate to="/" replace />;
}

/** The chat is for customers only: a platform admin always lands on the admin console. */
export function RequireCustomer({ children }: { children: ReactNode }) {
  const me = useMe();
  return me.role === "admin" ? <Navigate to="/admin" replace /> : <>{children}</>;
}
