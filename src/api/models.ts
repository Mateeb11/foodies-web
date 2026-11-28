// Model list for the admin settings picker.
export interface ModelOption {
  id: string;
  /** Friendly name from the API when it gives one, else the id. */
  label: string;
}

/**
 * GET /admin/models → options in the API's order (it lists the recommended models first).
 * Accepts `[{id, label?|name?}]`, `["id", …]` or `{models: [...]}`; drops blanks and duplicates.
 */
export function normalizeModels(raw: unknown): ModelOption[] {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" && Array.isArray((raw as { models?: unknown }).models) ? (raw as { models: unknown[] }).models : [];
  const seen = new Set<string>();
  const out: ModelOption[] = [];
  for (const m of list) {
    const o = (typeof m === "string" ? { id: m } : m) as { id?: unknown; label?: unknown; name?: unknown };
    const id = typeof o?.id === "string" ? o.id.trim() : "";
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const label = [o.label, o.name].find((v): v is string => typeof v === "string" && v.trim() !== "")?.trim() ?? id;
    out.push({ id, label });
  }
  return out;
}
