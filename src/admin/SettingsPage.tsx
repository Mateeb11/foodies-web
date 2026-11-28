import { useEffect, useState } from "react";
import { api } from "../api/api";
import type { ModelOption } from "../api/models";
import type { AgentSettings, Provider } from "../api/types";
import { formatDate, useI18n } from "../i18n/i18n";
import { ErrorText, Loading } from "../ui/bits";
import { useLoad } from "../ui/useLoad";

const PROVIDERS: { id: Provider; label: string }[] = [
  { id: "openrouter", label: "OpenRouter" },
  { id: "gemini", label: "Google Gemini" },
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
];

type Draft = Omit<AgentSettings, "updated_at">;

const CUSTOM = "__custom__";

export function SettingsPage() {
  const { locale } = useI18n();
  const { data, error, loading, reload } = useLoad(() => api.admin.settings(), []);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [customModel, setCustomModel] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) {
      const { updated_at: _ignored, ...rest } = data.settings;
      setDraft(rest);
    }
  }, [data]);

  const provider = draft?.provider;
  useEffect(() => {
    if (!provider) return;
    api.admin.models(provider).then(setModels).catch(() => setModels([]));
  }, [provider]);

  if (loading && !data) return <Loading />;
  if (!data || !draft) return <ErrorText error={error} />;

  // A model that is not in the list (or no list at all) is edited as free text.
  const showCustom = customModel || !models.length || !models.some((m) => m.id === draft.model);
  const keyStatus = data.keys.find((k) => k.provider === draft.provider);
  const isPlatform = draft.provider === data.platform_key_provider;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft({ ...draft, [k]: v });

  async function run(fn: () => Promise<unknown>, okText: string) {
    setSaving(true);
    setStatus(null);
    try {
      await fn();
      setStatus({ ok: true, text: okText });
      reload();
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <h1>Agent settings</h1>
      <p className="muted small">Last updated {formatDate(locale, data.settings.updated_at)}. Changes apply to the next chat turn.</p>

      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => api.admin.saveSettings(draft), "Settings saved.");
        }}
      >
        <section className="panel">
          <h2>Model</h2>
          <label className="field">
            <span>Provider</span>
            <select className="input" value={draft.provider} onChange={(e) => {
                setCustomModel(false);
                set("provider", e.target.value as Provider);
              }}>
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          {isPlatform ? (
            <p className="note">API key provided by the platform — any OpenRouter model can be used.</p>
          ) : (
            <div className="field">
              <span>
                API key{" "}
                <span className={keyStatus?.has_key ? "chip chip--green" : "chip chip--warn"}>{keyStatus?.has_key ? "set" : "not set"}</span>
              </span>
              <div className="row">
                <input
                  className="input"
                  type="password"
                  autoComplete="off"
                  placeholder={keyStatus?.has_key ? "Enter a new key to replace it" : "Paste the provider API key"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
                <button
                  type="button"
                  className="btn"
                  disabled={!apiKey.trim() || saving}
                  onClick={() =>
                    run(async () => {
                      await api.admin.setKey(draft.provider, apiKey.trim());
                      setApiKey("");
                    }, "Key saved.")
                  }
                >
                  Save key
                </button>
                {keyStatus?.has_key && (
                  <button type="button" className="btn" disabled={saving} onClick={() => run(() => api.admin.removeKey(draft.provider), "Key removed.")}>
                    Remove
                  </button>
                )}
              </div>
              <span className="muted small">Stored encrypted on the server; it is never shown again.</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="model">Model</label>
            {models.length > 0 && (
              <select
                id="model"
                className="input"
                value={showCustom ? CUSTOM : draft.model}
                onChange={(e) => {
                  const custom = e.target.value === CUSTOM;
                  setCustomModel(custom);
                  if (!custom) set("model", e.target.value);
                }}
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label === m.id ? m.id : `${m.label} (${m.id})`}
                  </option>
                ))}
                <option value={CUSTOM}>Other model id…</option>
              </select>
            )}
            {showCustom && (
              <input
                id={models.length ? undefined : "model"}
                className="input"
                placeholder="provider/model-id"
                value={draft.model}
                onChange={(e) => set("model", e.target.value)}
                required
              />
            )}
          </div>

          <label className="field">
            <span>Reasoning effort</span>
            <select
              className="input"
              value={draft.reasoning_effort ?? ""}
              onChange={(e) => set("reasoning_effort", (e.target.value || null) as Draft["reasoning_effort"])}
            >
              <option value="">Provider default</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>

          <label className="check">
            <input type="checkbox" checked={draft.thinking_enabled} onChange={(e) => set("thinking_enabled", e.target.checked)} />
            Extended thinking
          </label>
          {draft.thinking_enabled && (
            <label className="field">
              <span>Thinking budget (tokens)</span>
              <input
                className="input"
                type="number"
                min={256}
                step={256}
                placeholder="1024"
                value={draft.thinking_budget ?? ""}
                onChange={(e) => set("thinking_budget", e.target.value ? Number(e.target.value) : null)}
              />
            </label>
          )}
        </section>

        <section className="panel">
          <h2>Experience</h2>
          <label className="check">
            <input type="checkbox" checked={draft.genui_enabled} onChange={(e) => set("genui_enabled", e.target.checked)} />
            Generative UI (cards, order card, map picker). Off = plain Markdown replies, orders confirmed in chat.
          </label>
          <label className="field">
            <span>Persona / system prompt</span>
            <textarea className="input" rows={8} value={draft.persona_prompt} onChange={(e) => set("persona_prompt", e.target.value)} />
            <span className="muted small">A fixed safety policy always applies before this prompt.</span>
          </label>
        </section>

        <div className="row">
          <button className="btn btn--primary" disabled={saving}>
            Save settings
          </button>
          {status && <span className={status.ok ? "ok" : "error"}>{status.text}</span>}
        </div>
      </form>
    </div>
  );
}
