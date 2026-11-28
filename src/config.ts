// Build-time settings from Vite env. `import.meta.env` is optional-chained so this module can also be
// loaded outside Vite (the OpenUI CLI bundles the component library for Node to generate the prompt).
const env: Record<string, string | undefined> = (import.meta as { env?: Record<string, string> }).env ?? {};

export const config = {
  agentUrl: (env.VITE_AGENT_URL ?? "").replace(/\/$/, ""),
  supabaseUrl: env.VITE_SUPABASE_URL ?? "",
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY ?? "",
  useMocks: env.VITE_USE_MOCKS === "true",
};

export const DEMO_PASSWORD = "Foodies#2026";

export const DEMO_ACCOUNTS = [
  { email: "admin@foodies.demo", note: "platform admin" },
  { email: "layla@foodies.demo", note: "spice lover" },
  { email: "omar@foodies.demo", note: "vegetarian, peanut allergy" },
  { email: "noura@foodies.demo", note: "gluten-free, loves salmon" },
  { email: "faisal@foodies.demo", note: "burgers and grills" },
  { email: "reem@foodies.demo", note: "sweet tooth" },
  { email: "hana@foodies.demo", note: "new user, no history" },
  { email: "yousef@foodies.demo", note: "new user, no history" },
];
