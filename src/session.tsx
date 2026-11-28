import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { api } from "./api/api";
import type { Me } from "./api/types";
import { signOut, useSession } from "./auth/auth";
import { useAdoptProfileLocale, useI18n } from "./i18n/i18n";

const MeContext = createContext<Me | null>(null);

export function useMe(): Me {
  const me = useContext(MeContext);
  if (!me) throw new Error("useMe() outside RequireAuth");
  return me;
}

function Splash({ children }: { children: ReactNode }) {
  return <div className="splash">{children}</div>;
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
    api
      .me()
      .then(setMe)
      .catch((e: Error) => setError(e.message))
      .finally(() => clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (signedIn) load();
    else setMe(null);
  }, [signedIn, load]);

  useAdoptProfileLocale(me?.locale);

  if (!ready) return <Splash>{t("common.loading")}</Splash>;
  if (!signedIn) return <Navigate to="/login" replace />;
  if (error) {
    return (
      <Splash>
        <p className="error">{error}</p>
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
        <div className="spinner" />
        {slow && <p className="muted small">Waking up the assistant service — the first request can take up to a minute.</p>}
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
