// The only module (with supabase.ts) that knows about Supabase. Everything else asks this one for a token.
import { useEffect, useState } from "react";
import { config, DEMO_ACCOUNTS, DEMO_PASSWORD } from "../config";
import { supabase } from "./supabase";

const MOCK_KEY = "foodies.mockSession";
const listeners = new Set<(signedIn: boolean) => void>();

function notify(signedIn: boolean) {
  listeners.forEach((cb) => cb(signedIn));
}

/** Mock mode: a fake session in localStorage; the "token" is the email (the mock API reads it). */
function mockEmail(): string | null {
  try {
    return localStorage.getItem(MOCK_KEY);
  } catch {
    return null;
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  if (config.useMocks) {
    const known = DEMO_ACCOUNTS.some((a) => a.email === email.trim().toLowerCase());
    if (!known || password !== DEMO_PASSWORD) throw new Error("Invalid login credentials");
    localStorage.setItem(MOCK_KEY, email.trim().toLowerCase());
    notify(true);
    return;
  }
  const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  if (config.useMocks) {
    localStorage.removeItem(MOCK_KEY);
    notify(false);
    return;
  }
  await supabase().auth.signOut();
}

export async function getAccessToken(): Promise<string | null> {
  if (config.useMocks) return mockEmail();
  const { data } = await supabase().auth.getSession();
  return data.session?.access_token ?? null;
}

export function onAuthChange(cb: (signedIn: boolean) => void): () => void {
  if (config.useMocks) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }
  const { data } = supabase().auth.onAuthStateChange((_event, session) => cb(Boolean(session)));
  return () => data.subscription.unsubscribe();
}

export function useSession(): { ready: boolean; signedIn: boolean } {
  const [state, setState] = useState({ ready: false, signedIn: false });
  useEffect(() => {
    let alive = true;
    getAccessToken().then((token) => alive && setState({ ready: true, signedIn: Boolean(token) }));
    const off = onAuthChange((signedIn) => setState({ ready: true, signedIn }));
    return () => {
      alive = false;
      off();
    };
  }, []);
  return state;
}
