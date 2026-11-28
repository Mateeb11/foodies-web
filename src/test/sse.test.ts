import { describe, expect, it } from "vitest";
import { readChatStream, SSEParser, toChatEvent } from "../api/chat";

describe("SSEParser", () => {
  it("parses complete events", () => {
    const p = new SSEParser();
    expect(p.push('event: delta\ndata: {"text":"Hi"}\n\nevent: done\ndata: {}\n\n')).toEqual([
      { event: "delta", data: '{"text":"Hi"}' },
      { event: "done", data: "{}" },
    ]);
  });

  it("buffers events split across chunks", () => {
    const p = new SSEParser();
    expect(p.push("event: del")).toEqual([]);
    expect(p.push('ta\ndata: {"te')).toEqual([]);
    expect(p.push('xt":"a"}\n')).toEqual([]);
    expect(p.push("\n")).toEqual([{ event: "delta", data: '{"text":"a"}' }]);
  });

  it("ignores ping comments, handles CRLF and joins multi-line data", () => {
    const p = new SSEParser();
    expect(p.push(": ping\r\n\r\nevent: x\r\ndata: line1\r\ndata: line2\r\n\r\n")).toEqual([{ event: "x", data: "line1\nline2" }]);
  });

  it("defaults the event name to message", () => {
    expect(new SSEParser().push("data: 1\n\n")).toEqual([{ event: "message", data: "1" }]);
  });
});

describe("toChatEvent", () => {
  it("types known events and drops unknown ones or bad JSON", () => {
    expect(toChatEvent({ event: "tool_call", data: '{"id":"1","name":"recommend","args":{}}' })).toEqual({
      type: "tool_call",
      data: { id: "1", name: "recommend", args: {} },
    });
    expect(toChatEvent({ event: "mystery", data: "{}" })).toBeNull();
    expect(toChatEvent({ event: "delta", data: "{not json" })).toBeNull();
  });
});

describe("readChatStream", () => {
  it("yields typed events from a byte stream, including a final event without trailing blank line", async () => {
    const enc = new TextEncoder();
    const chunks = [
      'event: conversation\ndata: {"conversation_id":"c1","title":"Hi"}\n\n',
      'event: delta\ndata: {"text":"مر',
      'حبا"}\n\n: ping\n\n',
      'event: message\ndata: {"message_id":"m1","content":"مرحبا","created_at":"2026-01-01T00:00:00Z"}\n\n',
      "event: done\ndata: {}",
    ];
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        chunks.forEach((s) => c.enqueue(enc.encode(s)));
        c.close();
      },
    });
    const events = [];
    for await (const ev of readChatStream(body)) events.push(ev);
    expect(events.map((e) => e.type)).toEqual(["conversation", "delta", "message", "done"]);
    expect(events[1]).toEqual({ type: "delta", data: { text: "مرحبا" } });
  });
});
