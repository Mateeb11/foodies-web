import { useEffect } from "react";
import { api } from "../api/api";
import type { Preference } from "../api/types";
import type { MessageKey } from "../i18n/en";
import { useI18n } from "../i18n/i18n";
import { ErrorText, Loading } from "../ui/bits";
import { Icon } from "../ui/icons";
import { useLoad } from "../ui/useLoad";

const KINDS = ["allergy", "diet", "like", "dislike", "spice", "budget", "cuisine"] as const;

export function preferenceText(p: Preference, money: (n: number) => string): string {
  const subject = p.subject.replaceAll("_", " ");
  if (p.kind === "spice") return `🌶 ${p.value ?? subject}/3`;
  if (p.kind === "budget" && p.value) return `≤ ${money(Number(p.value))}`;
  return p.value && p.value !== p.subject ? `${subject}: ${p.value}` : subject;
}

/** Mounted only while open, so each opening loads fresh memory. */
export function MemoryDrawer({ onClose }: { onClose: () => void }) {
  const { t, money } = useI18n();
  const { data, setData, error, loading, reload } = useLoad(() => api.memory(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function remove(id: string) {
    if (!data) return;
    setData({ ...data, preferences: data.preferences.filter((p) => p.id !== id) });
    try {
      await api.removePreference(id);
    } catch {
      reload();
    }
  }

  const groups = data
    ? [...KINDS, "other" as const]
        .map((kind) => ({
          kind,
          items: data.preferences.filter((p) => (kind === "other" ? !(KINDS as readonly string[]).includes(p.kind) : p.kind === kind)),
        }))
        .filter((g) => g.items.length)
    : [];
  // Readable labels, without spice levels (shown as a preference) and without duplicates such as the
  // dish family "butter_chicken" and the stated like "butter chicken".
  const labels = (keep: (score: number) => boolean, max: number) => [
    ...new Set(
      (data?.affinities ?? [])
        .filter((a) => keep(a.score) && a.attribute_type !== "spice")
        .map((a) => a.attribute_value.replaceAll("_", " ")),
    ),
  ].slice(0, max);
  const loves = labels((s) => s > 0, 6);
  const avoids = labels((s) => s < 0, 4);
  const empty = data && !groups.length && !loves.length && !avoids.length && !data.recent_ratings.length;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" role="dialog" aria-label={t("memory.title")} onClick={(e) => e.stopPropagation()}>
        <header className="drawer__head">
          <h2>{t("memory.title")}</h2>
          <button type="button" className="btn btn--ghost btn--icon" onClick={onClose} aria-label={t("memory.close")}>
            <Icon name="x" />
          </button>
        </header>
        {loading && !data && <Loading />}
        <ErrorText error={error} />
        {empty && <p className="muted">{t("memory.empty")}</p>}

        {groups.length > 0 && (
          <section>
            <h3>{t("memory.preferences")}</h3>
            {groups.map((g) => (
              <div key={g.kind} className="memory-group">
                <div className="memory-group__label">{t(`memory.kind.${g.kind}` as MessageKey)}</div>
                <div className="chips">
                  {g.items.map((p) => (
                    <span key={p.id} className={p.strength < 0 ? "chip chip--warn" : "chip"}>
                      {preferenceText(p, money)}
                      {p.source === "inferred" && <em className="muted"> · {t("memory.inferred")}</em>}
                      <button type="button" className="chip__x" onClick={() => remove(p.id)} aria-label={t("memory.remove")}>
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {(loves.length > 0 || avoids.length > 0) && (
          <section>
            <h3>{t("memory.fromRatings")}</h3>
            {loves.length > 0 && (
              <p>
                <strong>{t("memory.loves")}:</strong> {loves.join(", ")}
              </p>
            )}
            {avoids.length > 0 && (
              <p>
                <strong>{t("memory.avoids")}:</strong> {avoids.join(", ")}
              </p>
            )}
          </section>
        )}

        {data && data.recent_ratings.length > 0 && (
          <section>
            <h3>{t("memory.recent")}</h3>
            <ul className="plain-list">
              {data.recent_ratings.map((r) => (
                <li key={r.rating_id}>
                  <span className="stars-inline">{"★".repeat(r.stars)}</span> {r.item_name}{" "}
                  <span className="muted small">· {r.restaurant_name}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}
