// Build-time settings from Vite env. `import.meta.env` is optional-chained so this module can also be
// loaded outside Vite (the OpenUI CLI bundles the component library for Node to generate the prompt).
const env: Record<string, string | undefined> = (import.meta as { env?: Record<string, string> }).env ?? {};

export const config = {
  agentUrl: (env.VITE_AGENT_URL ?? "").replace(/\/$/, ""),
  supabaseUrl: env.VITE_SUPABASE_URL ?? "",
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY ?? "",
  useMocks: env.VITE_USE_MOCKS === "true",
};
