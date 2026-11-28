import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { signIn, useSession } from "./auth/auth";
import { config } from "./config";
import { useI18n } from "./i18n/i18n";
import { LanguageToggle, Logo, ThemeToggle } from "./ui/bits";

export function LoginPage() {
  const { t } = useI18n();
  const { ready, signedIn } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (ready && signedIn) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <div className="login__corner">
        <ThemeToggle />
        <LanguageToggle />
      </div>
      <form className="login__card" onSubmit={submit}>
        <Logo large />
        <p className="muted">{t("app.tagline")}</p>
        <h1 className="login__title">{t("login.title")}</h1>
        <label className="field">
          <span>{t("login.email")}</span>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>{t("login.password")}</span>
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="error small">{error}</p>}
        <button className="btn btn--primary btn--block" disabled={busy}>
          {busy ? t("login.busy") : t("login.submit")}
        </button>

        {config.useMocks && <p className="muted small">{t("login.mock")}</p>}
      </form>
    </div>
  );
}
