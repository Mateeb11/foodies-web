// POST /chat as Server-Sent Events. EventSource can't POST or send headers, so we read the body stream.
import { agentFetch, ensureOk } from "./client";
import type { ChatEvent, ChatRequest } from "./types";

export interface SSEMessage {
  event: string;
  data: string;
}

/**
 * Incremental SSE parser: feed text chunks, get complete events back.
 * Handles CRLF, multi-line `data:`, `:` comments (pings) and events split across chunks.
 */
export class SSEParser {
  private buffer = "";

  push(chunk: string): SSEMessage[] {
    this.buffer += chunk.replace(/\r\n?/g, "\n");
    const out: SSEMessage[] = [];
    let idx: number;
    while ((idx = this.buffer.indexOf("\n\n")) !== -1) {
      const block = this.buffer.slice(0, idx);
      this.buffer = this.buffer.slice(idx + 2);
      let event = "message";
      const data: string[] = [];
      for (const line of block.split("\n")) {
        if (!line || line.startsWith(":")) continue;
        const colon = line.indexOf(":");
        const field = colon === -1 ? line : line.slice(0, colon);
        let value = colon === -1 ? "" : line.slice(colon + 1);
        if (value.startsWith(" ")) value = value.slice(1);
        if (field === "event") event = value;
        else if (field === "data") data.push(value);
      }
      if (data.length) out.push({ event, data: data.join("\n") });
    }
    return out;
  }
}

/** Turn a raw SSE message into a typed chat event; unknown events and bad JSON are skipped. */
export function toChatEvent(msg: SSEMessage): ChatEvent | null {
  const known = ["conversation", "tool_call", "tool_result", "restaurant", "delta", "message", "error", "done"];
  if (!known.includes(msg.event)) return null;
  try {
    return { type: msg.event, data: JSON.parse(msg.data) } as ChatEvent;
  } catch {
    return null;
  }
}

export async function* readChatStream(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = new SSEParser();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const msg of parser.push(decoder.decode(value, { stream: true }))) {
        const ev = toChatEvent(msg);
        if (ev) yield ev;
      }
    }
    for (const msg of parser.push(decoder.decode() + "\n\n")) {
      const ev = toChatEvent(msg);
      if (ev) yield ev;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function* streamChat(req: ChatRequest): AsyncGenerator<ChatEvent> {
  const res = await ensureOk(await agentFetch("POST", "/chat", req));
  if (!res.body) throw new Error("Empty response");
  yield* readChatStream(res.body);
}
