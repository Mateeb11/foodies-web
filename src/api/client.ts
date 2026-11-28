import { getAccessToken, signOut } from "../auth/auth";
import { config } from "../config";

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Raw fetch against the agent API with the user's token. Used by `request` and the chat stream. */
export async function agentFetch(method: string, path: string, body?: unknown): Promise<Response> {
  const token = await getAccessToken();
  const init: RequestInit = {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };
  if (config.useMocks) {
    const { mockFetch } = await import("./mock");
    return mockFetch(method, path, body, token);
  }
  let res: Response;
  try {
    res = await fetch(`${config.agentUrl}${path}`, init);
  } catch {
    throw new ApiError(0, "network_error", "Can't reach the assistant service. It may be waking up — try again in a moment.");
  }
  if (res.status === 401) {
    await signOut();
    if (!location.pathname.startsWith("/login")) location.assign("/login");
  }
  return res;
}

async function toError(res: Response): Promise<ApiError> {
  try {
    const body = await res.json();
    return new ApiError(res.status, body?.error?.code ?? "error", body?.error?.message ?? res.statusText);
  } catch {
    return new ApiError(res.status, "error", res.statusText || `HTTP ${res.status}`);
  }
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await agentFetch(method, path, body);
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function ensureOk(res: Response): Promise<Response> {
  if (!res.ok) throw await toError(res);
  return res;
}
