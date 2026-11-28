import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config";

let client: SupabaseClient | null = null;

/** Created lazily so importing this module never needs the env (tests, prompt generation). */
export function supabase(): SupabaseClient {
  if (!client) {
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      throw new Error("VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set (or VITE_USE_MOCKS=true).");
    }
    client = createClient(config.supabaseUrl, config.supabaseAnonKey);
  }
  return client;
}
